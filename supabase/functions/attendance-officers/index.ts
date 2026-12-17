import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import {
  buildCorsHeaders,
  jsonResponse,
  resolveSafeInviteRedirectUrl,
} from '../_shared/cors.ts';
import {
  authenticateRequestUser,
  buildAuthUsersEmailMap,
  findAuthUserByEmail,
  getSupabaseClients,
} from '../_shared/supabaseAdmin.ts';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface VerifiedAdminContext {
  userId: string;
  userEmail: string;
  churchId: string;
  churchName: string;
  churchSlug: string;
}

async function verifyChurchAdminContext(
  supabaseAdmin: ReturnType<typeof getSupabaseClients> extends infer T
    ? T extends { ok: true; supabaseAdmin: infer C }
      ? C
      : never
    : never,
  userId: string,
  userEmail: string
): Promise<
  | { ok: true; admin: VerifiedAdminContext }
  | { ok: false; status: number; error: string }
> {
  const { data: memberships, error: memError } = await supabaseAdmin
    .from('church_memberships')
    .select('id, church_id, role, status')
    .eq('user_id', userId);

  if (memError) {
    return { ok: false, status: 500, error: memError.message };
  }

  if (!memberships || memberships.length === 0) {
    return {
      ok: false,
      status: 403,
      error: 'You do not have an active church membership.',
    };
  }

  if (memberships.length > 1) {
    return {
      ok: false,
      status: 403,
      error: 'Multiple church memberships detected for this account.',
    };
  }

  const membership = memberships[0];
  if (membership.status !== 'active') {
    return {
      ok: false,
      status: 403,
      error: 'Your church membership is not active.',
    };
  }

  if (membership.role !== 'church_admin') {
    return {
      ok: false,
      status: 403,
      error: 'Only authorized Church Administrators can manage Attendance Officers.',
    };
  }

  const { data: churchRow, error: churchErr } = await supabaseAdmin
    .from('churches')
    .select('id, name, slug, status')
    .eq('id', membership.church_id)
    .maybeSingle();

  if (churchErr || !churchRow) {
    return {
      ok: false,
      status: 404,
      error: 'Authorized church workspace was not found.',
    };
  }

  if (churchRow.status === 'suspended') {
    return {
      ok: false,
      status: 403,
      error: 'This church workspace is currently suspended.',
    };
  }

  return {
    ok: true,
    admin: {
      userId,
      userEmail,
      churchId: churchRow.id,
      churchName: churchRow.name,
      churchSlug: churchRow.slug,
    },
  };
}

async function listChurchOfficers(
  supabaseAdmin: ReturnType<typeof getSupabaseClients> extends infer T
    ? T extends { ok: true; supabaseAdmin: infer C }
      ? C
      : never
    : never,
  churchId: string
) {
  const { data: rows, error } = await supabaseAdmin
    .from('church_memberships')
    .select('id, user_id, church_id, invited_email, role, assigned_station, status, created_at')
    .eq('church_id', churchId)
    .eq('role', 'attendance_officer')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false as const, error: error.message, officers: [] };
  }

  const visibleRows = (rows || []).filter(
    (r) => !(r.user_id === null && r.status === 'inactive' && !r.invited_email)
  );

  const userIds = Array.from(
    new Set(visibleRows.map((r) => r.user_id).filter((id): id is string => Boolean(id)))
  );
  const pendingEmails = Array.from(
    new Set(
      visibleRows
        .filter((r) => !r.user_id && r.invited_email)
        .map((r) => String(r.invited_email).trim().toLowerCase())
    )
  );

  const profilesById = new Map<
    string,
    { id: string; full_name: string | null; email: string | null; phone: string | null }
  >();
  if (userIds.length > 0) {
    const { data: profileRows } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, phone')
      .in('id', userIds);

    for (const p of profileRows || []) {
      profilesById.set(p.id, p);
    }
  }

  const authUsersByEmail = await buildAuthUsersEmailMap(supabaseAdmin, pendingEmails);

  const officers = visibleRows.map((r) => {
    const profile = r.user_id ? profilesById.get(r.user_id) : undefined;
    const normalizedPendingEmail = r.invited_email
      ? String(r.invited_email).trim().toLowerCase()
      : '';
    const authMatch = normalizedPendingEmail
      ? authUsersByEmail.get(normalizedPendingEmail)
      : undefined;

    const email = profile?.email || normalizedPendingEmail || authMatch?.email || '';
    const metadataFullName =
      typeof authMatch?.user_metadata?.full_name === 'string'
        ? authMatch.user_metadata.full_name.trim()
        : '';
    const fullName =
      profile?.full_name?.trim() ||
      metadataFullName ||
      (email ? email.split('@')[0] : 'Invited Officer');

    return {
      id: r.id,
      churchId: r.church_id,
      userId: r.user_id,
      fullName,
      email,
      phone: profile?.phone || '',
      role: 'attendance_officer' as const,
      status: r.status as 'active' | 'invited' | 'inactive',
      assignedStation: r.assigned_station || 'Main Sanctuary Entrance',
      invitationAccepted: Boolean(r.user_id && r.status !== 'invited'),
      addedAt: r.created_at ? String(r.created_at).split('T')[0] : '',
      createdAt: r.created_at || undefined,
    };
  });

  return { ok: true as const, officers };
}

async function sendOfficerAuthEmail(options: {
  supabaseAdmin: ReturnType<typeof getSupabaseClients> extends infer T
    ? T extends { ok: true; supabaseAdmin: infer C }
      ? C
      : never
    : never;
  supabaseAnon: ReturnType<typeof getSupabaseClients> extends infer T
    ? T extends { ok: true; supabaseAnon: infer A }
      ? A
      : never
    : never;
  email: string;
  fullName: string;
  assignedStation: string;
  churchId: string;
  churchName: string;
  existingAuthUser: Awaited<ReturnType<typeof findAuthUserByEmail>>;
  redirectTo?: string;
}): Promise<{ ok: true; deliveryMode: 'invite' | 'magiclink' } | { ok: false; error: string }> {
  const {
    supabaseAdmin,
    supabaseAnon,
    email,
    fullName,
    assignedStation,
    churchName,
    existingAuthUser,
    redirectTo,
  } = options;

  // Case 1: New Auth user OR unconfirmed existing Auth user -> use Supabase Auth admin inviteUserByEmail
  if (!existingAuthUser || !existingAuthUser.email_confirmed_at) {
    const inviteRes = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: {
        full_name: fullName,
        invited_role: 'attendance_officer',
        invited_church_name: churchName,
        assigned_station: assignedStation,
      },
    });

    if (!inviteRes.error) {
      return { ok: true, deliveryMode: 'invite' };
    }

    // If Supabase still reports already registered (e.g., edge state), fall through to OTP magic link if confirmed
    if (!/already\s+(been\s+)?registered|already\s+exists/i.test(inviteRes.error.message)) {
      return { ok: false, error: inviteRes.error.message };
    }
  }

  // Case 2: Existing confirmed Auth account without a church -> send secure magic-link verification without duplicating user
  if (!supabaseAnon) {
    return {
      ok: false,
      error:
        'SUPABASE_ANON_KEY is required on the server to send verification links to existing accounts.',
    };
  }

  if (existingAuthUser) {
    const existingMeta = (existingAuthUser.user_metadata || {}) as Record<string, unknown>;
    if (!existingMeta.full_name && fullName) {
      await supabaseAdmin.auth.admin.updateUserById(existingAuthUser.id, {
        user_metadata: {
          ...existingMeta,
          full_name: fullName,
        },
      });
    }
  }

  const otpRes = await supabaseAnon.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: redirectTo,
    },
  });

  if (otpRes.error) {
    return { ok: false, error: otpRes.error.message };
  }

  return { ok: true, deliveryMode: 'magiclink' };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, 405, { success: false, message: 'Method not allowed.' });
  }

  const clients = getSupabaseClients();
  if (!clients.ok) {
    return jsonResponse(req, 500, { success: false, message: clients.error });
  }
  const { supabaseAdmin, supabaseAnon } = clients;

  // 1. Authenticate requesting user
  const authResult = await authenticateRequestUser(req, supabaseAdmin);
  if (!authResult.ok) {
    return jsonResponse(req, authResult.status, {
      success: false,
      message: authResult.error,
    });
  }

  // 2-3. Verify active church_admin membership & derive church_id strictly from DB
  const adminCheck = await verifyChurchAdminContext(
    supabaseAdmin,
    authResult.user.id,
    authResult.normalizedEmail
  );
  if (!adminCheck.ok) {
    return jsonResponse(req, adminCheck.status, {
      success: false,
      message: adminCheck.error,
    });
  }
  const { admin } = adminCheck;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse(req, 400, { success: false, message: 'Invalid JSON request body.' });
  }

  const action = String(body.action || 'list').trim();

  // LIST OFFICERS
  if (action === 'list') {
    const listed = await listChurchOfficers(supabaseAdmin, admin.churchId);
    if (!listed.ok) {
      return jsonResponse(req, 500, { success: false, message: listed.error });
    }
    return jsonResponse(req, 200, { success: true, officers: listed.officers });
  }

  // INVITE ATTENDANCE OFFICER (10-Step Trusted Flow)
  if (action === 'invite') {
    const cleanName = String(body.fullName || '').trim();
    const normalizedEmail = String(body.email || '').trim().toLowerCase();
    const cleanStation = String(body.assignedStation || '').trim() || 'Main Sanctuary Entrance';
    const requestedRedirect =
      typeof body.redirectTo === 'string' ? body.redirectTo : undefined;

    if (cleanName.length < 2 || cleanName.length > 120) {
      return jsonResponse(req, 400, {
        success: false,
        message: 'Please provide the officer’s full name (2–120 characters).',
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 254) {
      return jsonResponse(req, 400, {
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (normalizedEmail === admin.userEmail) {
      return jsonResponse(req, 409, {
        success: false,
        message: 'You are already the Church Administrator for this church and cannot invite yourself.',
      });
    }

    if (cleanStation.length > 120) {
      return jsonResponse(req, 400, {
        success: false,
        message: 'Assigned station name must be 120 characters or fewer.',
      });
    }

    // 5-7. Check if email already belongs to an existing Auth/Profile account & enforce one-user-one-church
    const existingAuthUser = await findAuthUserByEmail(supabaseAdmin, normalizedEmail);

    if (existingAuthUser) {
      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('id, is_platform_super_admin')
        .eq('id', existingAuthUser.id)
        .maybeSingle();

      if (existingProfile?.is_platform_super_admin === true) {
        return jsonResponse(req, 409, {
          success: false,
          message: 'Platform Super Administrator accounts cannot be invited as Attendance Officers.',
        });
      }

      const { data: existingMemberships, error: memCheckErr } = await supabaseAdmin
        .from('church_memberships')
        .select('id, church_id, role, status')
        .eq('user_id', existingAuthUser.id);

      if (memCheckErr) {
        return jsonResponse(req, 500, { success: false, message: memCheckErr.message });
      }

      if (existingMemberships && existingMemberships.length > 0) {
        const sameChurch = existingMemberships.some((m) => m.church_id === admin.churchId);
        return jsonResponse(req, 409, {
          success: false,
          message: sameChurch
            ? 'This account already belongs to your church.'
            : 'This user already belongs to another church. Each Koinonia Time account can belong to only one church.',
        });
      }
    }

    // 8. Prevent duplicate pending invitations
    const { data: pendingInvites, error: pendingErr } = await supabaseAdmin
      .from('church_memberships')
      .select('id, church_id, status, invited_email')
      .is('user_id', null)
      .ilike('invited_email', normalizedEmail);

    if (pendingErr) {
      return jsonResponse(req, 500, { success: false, message: pendingErr.message });
    }

    const sameChurchPending = (pendingInvites || []).find(
      (p) => p.church_id === admin.churchId
    );
    if (sameChurchPending) {
      return jsonResponse(req, 409, {
        success: false,
        message:
          sameChurchPending.status === 'invited'
            ? 'A pending invitation already exists for this email in your church. Use Resend Invitation instead.'
            : 'An invitation record already exists for this email in your church.',
      });
    }

    // 9. Create pending invitation in church_memberships
    const { data: insertedMembership, error: insertErr } = await supabaseAdmin
      .from('church_memberships')
      .insert({
        church_id: admin.churchId,
        user_id: null,
        invited_email: normalizedEmail,
        role: 'attendance_officer',
        assigned_station: cleanStation,
        status: 'invited',
      })
      .select('id, user_id, church_id, invited_email, role, assigned_station, status, created_at')
      .single();

    if (insertErr || !insertedMembership) {
      const msg = insertErr?.message || 'Unable to create pending officer invitation.';
      const isConflict = insertErr?.code === '23505' || /duplicate key|unique/i.test(msg);
      return jsonResponse(req, isConflict ? 409 : 500, {
        success: false,
        message: isConflict
          ? 'A pending invitation already exists for this email address.'
          : msg,
      });
    }

    // 10. Send Supabase Auth invitation securely (and roll back DB row if delivery fails)
    const inviteRedirectTo = resolveSafeInviteRedirectUrl(req, requestedRedirect);
    const emailSend = await sendOfficerAuthEmail({
      supabaseAdmin,
      supabaseAnon,
      email: normalizedEmail,
      fullName: cleanName,
      assignedStation: cleanStation,
      churchId: admin.churchId,
      churchName: admin.churchName,
      existingAuthUser,
      redirectTo: inviteRedirectTo,
    });

    if (!emailSend.ok) {
      await supabaseAdmin
        .from('church_memberships')
        .delete()
        .eq('id', insertedMembership.id)
        .eq('church_id', admin.churchId)
        .is('user_id', null);

      return jsonResponse(req, 502, {
        success: false,
        message: `Invitation email could not be sent, so no pending invitation was saved: ${emailSend.error}`,
      });
    }

    const listed = await listChurchOfficers(supabaseAdmin, admin.churchId);
    const createdOfficer = listed.officers.find((o) => o.id === insertedMembership.id);

    return jsonResponse(req, 200, {
      success: true,
      deliveryMode: emailSend.deliveryMode,
      officer: createdOfficer,
      officers: listed.ok ? listed.officers : undefined,
      message:
        emailSend.deliveryMode === 'invite'
          ? `Invitation email sent to ${normalizedEmail} for ${cleanStation}.`
          : `Existing account detected without a church — an officer invitation verification link has been sent to ${normalizedEmail}.`,
    });
  }

  // RESEND INVITATION
  if (action === 'resend') {
    const membershipId = String(body.membershipId || '').trim();
    const requestedRedirect =
      typeof body.redirectTo === 'string' ? body.redirectTo : undefined;

    if (!UUID_REGEX.test(membershipId)) {
      return jsonResponse(req, 400, { success: false, message: 'Invalid invitation identifier.' });
    }

    const { data: targetRow, error: targetErr } = await supabaseAdmin
      .from('church_memberships')
      .select('id, user_id, church_id, invited_email, role, assigned_station, status')
      .eq('id', membershipId)
      .eq('church_id', admin.churchId)
      .eq('role', 'attendance_officer')
      .maybeSingle();

    if (targetErr || !targetRow) {
      return jsonResponse(req, 404, {
        success: false,
        message: 'Pending invitation not found in your church.',
      });
    }

    if (targetRow.user_id !== null || targetRow.status !== 'invited' || !targetRow.invited_email) {
      return jsonResponse(req, 409, {
        success: false,
        message: 'Only unaccepted pending invitations can be resent.',
      });
    }

    const invitedEmail = String(targetRow.invited_email).trim().toLowerCase();
    const existingAuthUser = await findAuthUserByEmail(supabaseAdmin, invitedEmail);

    if (existingAuthUser) {
      const { data: existingMemberships } = await supabaseAdmin
        .from('church_memberships')
        .select('id, church_id')
        .eq('user_id', existingAuthUser.id);

      if (existingMemberships && existingMemberships.length > 0) {
        return jsonResponse(req, 409, {
          success: false,
          message:
            'This user has already joined a church and can no longer accept a pending invitation.',
        });
      }
    }

    const fullNameFromMeta =
      typeof existingAuthUser?.user_metadata?.full_name === 'string'
        ? existingAuthUser.user_metadata.full_name.trim()
        : invitedEmail.split('@')[0];

    const inviteRedirectTo = resolveSafeInviteRedirectUrl(req, requestedRedirect);
    const emailSend = await sendOfficerAuthEmail({
      supabaseAdmin,
      supabaseAnon,
      email: invitedEmail,
      fullName: fullNameFromMeta,
      assignedStation: targetRow.assigned_station || 'Main Sanctuary Entrance',
      churchId: admin.churchId,
      churchName: admin.churchName,
      existingAuthUser,
      redirectTo: inviteRedirectTo,
    });

    if (!emailSend.ok) {
      return jsonResponse(req, 502, {
        success: false,
        message: `Failed to resend invitation email: ${emailSend.error}`,
      });
    }

    return jsonResponse(req, 200, {
      success: true,
      message: `Invitation email resent to ${invitedEmail}.`,
    });
  }

  // UPDATE OFFICER STATUS (Deactivate / Reactivate)
  if (action === 'update_status') {
    const membershipId = String(body.membershipId || '').trim();
    const nextStatus = String(body.status || '').trim();

    if (!UUID_REGEX.test(membershipId)) {
      return jsonResponse(req, 400, { success: false, message: 'Invalid officer identifier.' });
    }
    if (nextStatus !== 'active' && nextStatus !== 'inactive') {
      return jsonResponse(req, 400, {
        success: false,
        message: 'Status must be active or inactive.',
      });
    }

    const { data: targetRow, error: targetErr } = await supabaseAdmin
      .from('church_memberships')
      .select('id, user_id, church_id, invited_email, role, status')
      .eq('id', membershipId)
      .eq('church_id', admin.churchId)
      .eq('role', 'attendance_officer')
      .maybeSingle();

    if (targetErr || !targetRow) {
      return jsonResponse(req, 404, {
        success: false,
        message: 'Attendance Officer record not found in your church.',
      });
    }

    if (targetRow.user_id === admin.userId) {
      return jsonResponse(req, 403, {
        success: false,
        message: 'Administrators cannot modify their own membership here.',
      });
    }

    // Pending (unaccepted) invitations cannot be marked active manually; deactivating revokes them
    if (targetRow.user_id === null) {
      if (nextStatus === 'active') {
        return jsonResponse(req, 409, {
          success: false,
          message: 'An invited officer becomes active only after accepting their invitation link.',
        });
      }

      const { error: revokeErr } = await supabaseAdmin
        .from('church_memberships')
        .update({ status: 'inactive', invited_email: null })
        .eq('id', membershipId)
        .eq('church_id', admin.churchId)
        .eq('role', 'attendance_officer')
        .is('user_id', null);

      if (revokeErr) {
        return jsonResponse(req, 500, { success: false, message: revokeErr.message });
      }

      const listed = await listChurchOfficers(supabaseAdmin, admin.churchId);
      return jsonResponse(req, 200, {
        success: true,
        officers: listed.ok ? listed.officers : undefined,
        message: 'Pending invitation revoked.',
      });
    }

    const { error: updErr } = await supabaseAdmin
      .from('church_memberships')
      .update({ status: nextStatus })
      .eq('id', membershipId)
      .eq('church_id', admin.churchId)
      .eq('role', 'attendance_officer');

    if (updErr) {
      return jsonResponse(req, 500, { success: false, message: updErr.message });
    }

    const listed = await listChurchOfficers(supabaseAdmin, admin.churchId);
    return jsonResponse(req, 200, {
      success: true,
      officers: listed.ok ? listed.officers : undefined,
      message:
        nextStatus === 'inactive'
          ? 'Attendance Officer deactivated.'
          : 'Attendance Officer reactivated.',
    });
  }

  // UPDATE ASSIGNED STATION
  if (action === 'update_station') {
    const membershipId = String(body.membershipId || '').trim();
    const cleanStation = String(body.assignedStation || '').trim();

    if (!UUID_REGEX.test(membershipId)) {
      return jsonResponse(req, 400, { success: false, message: 'Invalid officer identifier.' });
    }
    if (!cleanStation || cleanStation.length > 120) {
      return jsonResponse(req, 400, {
        success: false,
        message: 'Please provide an assigned station (1–120 characters).',
      });
    }

    const { data: updated, error: updErr } = await supabaseAdmin
      .from('church_memberships')
      .update({ assigned_station: cleanStation })
      .eq('id', membershipId)
      .eq('church_id', admin.churchId)
      .eq('role', 'attendance_officer')
      .select('id')
      .maybeSingle();

    if (updErr) {
      return jsonResponse(req, 500, { success: false, message: updErr.message });
    }
    if (!updated) {
      return jsonResponse(req, 404, {
        success: false,
        message: 'Attendance Officer not found in your church.',
      });
    }

    const listed = await listChurchOfficers(supabaseAdmin, admin.churchId);
    return jsonResponse(req, 200, {
      success: true,
      officers: listed.ok ? listed.officers : undefined,
      message: `Assigned station updated to "${cleanStation}".`,
    });
  }

  return jsonResponse(req, 400, { success: false, message: `Unsupported action: ${action}` });
});
