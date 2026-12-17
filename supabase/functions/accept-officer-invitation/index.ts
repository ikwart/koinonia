import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { authenticateRequestUser, getSupabaseClients } from '../_shared/supabaseAdmin.ts';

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
  const { supabaseAdmin } = clients;

  // 1. Complete Supabase Auth verification using caller JWT
  const authResult = await authenticateRequestUser(req, supabaseAdmin);
  if (!authResult.ok) {
    return jsonResponse(req, authResult.status, {
      success: false,
      message: authResult.error,
    });
  }

  const { user, normalizedEmail } = authResult;

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }
  const action = String(body.action || 'accept').trim();
  if (action !== 'inspect' && action !== 'accept') {
    return jsonResponse(req, 400, { success: false, message: 'Unsupported action.' });
  }

  // 2. Prevent Platform Super Administrators from accepting single-church officer invitations
  const { data: profileRow, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('id, full_name, email, title, is_platform_super_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (profileErr) {
    return jsonResponse(req, 500, { success: false, message: profileErr.message });
  }

  if (profileRow?.is_platform_super_admin === true) {
    return jsonResponse(req, 403, {
      success: false,
      code: 'SUPER_ADMIN_ACCOUNT',
      message: 'Platform Super Administrator accounts cannot accept church Attendance Officer invitations.',
    });
  }

  // 3. Enforce one-church-per-user rule: check for any existing membership by user_id
  const { data: existingMemberships, error: existingMemErr } = await supabaseAdmin
    .from('church_memberships')
    .select('id, church_id, role, status, assigned_station')
    .eq('user_id', user.id);

  if (existingMemErr) {
    return jsonResponse(req, 500, { success: false, message: existingMemErr.message });
  }

  if (existingMemberships && existingMemberships.length > 0) {
    const existing = existingMemberships[0];
    const { data: existingChurch } = await supabaseAdmin
      .from('churches')
      .select('id, name, slug')
      .eq('id', existing.church_id)
      .maybeSingle();

    if (action === 'inspect') {
      return jsonResponse(req, 200, {
        success: true,
        hasPending: false,
        alreadyMember: true,
        existingMembership: {
          churchId: existing.church_id,
          churchName: existingChurch?.name || 'Your Church',
          churchSlug: existingChurch?.slug || '',
          role: existing.role,
          status: existing.status,
          assignedStation: existing.assigned_station,
        },
        message: 'Your account already belongs to a church workspace.',
      });
    }

    return jsonResponse(req, 409, {
      success: false,
      code: 'ALREADY_HAS_CHURCH',
      message:
        'Your account already belongs to a church. Koinonia Time strictly enforces one church per account.',
    });
  }

  // 4. Securely locate pending invitation by authenticated email (never trust church_id or role from request body)
  const { data: pendingRows, error: pendingErr } = await supabaseAdmin
    .from('church_memberships')
    .select('id, church_id, user_id, invited_email, role, assigned_station, status, created_at')
    .is('user_id', null)
    .eq('status', 'invited')
    .eq('role', 'attendance_officer')
    .ilike('invited_email', normalizedEmail)
    .order('created_at', { ascending: false });

  if (pendingErr) {
    return jsonResponse(req, 500, { success: false, message: pendingErr.message });
  }

  const matchedInvite = (pendingRows || []).find(
    (row) => (row.invited_email || '').trim().toLowerCase() === normalizedEmail
  );

  if (!matchedInvite) {
    if (action === 'inspect') {
      return jsonResponse(req, 200, {
        success: true,
        hasPending: false,
        alreadyMember: false,
        message: 'No pending Attendance Officer invitation was found for this email address.',
      });
    }
    return jsonResponse(req, 404, {
      success: false,
      code: 'NO_PENDING_INVITATION',
      message: 'No pending Attendance Officer invitation was found for your verified email address.',
    });
  }

  const { data: targetChurch, error: churchErr } = await supabaseAdmin
    .from('churches')
    .select('id, name, slug, status')
    .eq('id', matchedInvite.church_id)
    .maybeSingle();

  if (churchErr || !targetChurch) {
    return jsonResponse(req, 404, {
      success: false,
      message: 'The inviting church workspace no longer exists.',
    });
  }

  if (targetChurch.status === 'suspended') {
    return jsonResponse(req, 403, {
      success: false,
      message: `The workspace for ${targetChurch.name} is currently suspended.`,
    });
  }

  if (action === 'inspect') {
    return jsonResponse(req, 200, {
      success: true,
      hasPending: true,
      alreadyMember: false,
      invitation: {
        churchName: targetChurch.name,
        churchSlug: targetChurch.slug,
        assignedStation: matchedInvite.assigned_station || 'Main Sanctuary Entrance',
        role: matchedInvite.role,
        invitedEmail: normalizedEmail,
      },
    });
  }

  // 5. Ensure user's profile exists & preserves name/email safely
  const metaFullName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '';
  const fallbackName = metaFullName || normalizedEmail.split('@')[0] || 'Attendance Officer';

  if (!profileRow) {
    const { error: profInsErr } = await supabaseAdmin.from('profiles').insert({
      id: user.id,
      email: normalizedEmail,
      full_name: fallbackName,
      title: 'Attendance Officer',
      is_platform_super_admin: false,
    });
    if (profInsErr) {
      // Ignore duplicate race if trigger created profile concurrently
      if (!/duplicate key|unique/i.test(profInsErr.message)) {
        return jsonResponse(req, 500, { success: false, message: profInsErr.message });
      }
    }
  } else {
    const profPatch: Record<string, unknown> = {};
    if (!profileRow.email) profPatch.email = normalizedEmail;
    if (!profileRow.full_name && metaFullName) profPatch.full_name = metaFullName;
    if (!profileRow.title) profPatch.title = 'Attendance Officer';
    if (Object.keys(profPatch).length > 0) {
      await supabaseAdmin.from('profiles').update(profPatch).eq('id', user.id);
    }
  }

  // 6. Atomically link invitation -> set user_id, clear invited_email to NULL, activate status, preserve church_id & role
  const { data: linkedMembership, error: linkErr } = await supabaseAdmin
    .from('church_memberships')
    .update({
      user_id: user.id,
      invited_email: null,
      status: 'active',
    })
    .eq('id', matchedInvite.id)
    .is('user_id', null)
    .eq('status', 'invited')
    .eq('church_id', matchedInvite.church_id)
    .eq('role', 'attendance_officer')
    .select('id, user_id, church_id, role, assigned_station, status, created_at')
    .single();

  if (linkErr || !linkedMembership) {
    const msg = linkErr?.message || 'Unable to activate your Attendance Officer invitation.';
    const isConflict = linkErr?.code === '23505' || /duplicate key|unique/i.test(msg);
    return jsonResponse(req, isConflict ? 409 : 500, {
      success: false,
      message: isConflict
        ? 'Your account already has a church membership and cannot link a second church.'
        : msg,
    });
  }

  return jsonResponse(req, 200, {
    success: true,
    message: `Invitation accepted! Welcome to ${targetChurch.name} as Attendance Officer.`,
    church: {
      id: targetChurch.id,
      name: targetChurch.name,
      slug: targetChurch.slug,
    },
    membership: {
      id: linkedMembership.id,
      userId: linkedMembership.user_id,
      churchId: linkedMembership.church_id,
      role: linkedMembership.role,
      assignedStation: linkedMembership.assigned_station,
      status: linkedMembership.status,
    },
  });
});
