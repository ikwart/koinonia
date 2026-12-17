import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.100.0';

export function getSupabaseClients(): {
  ok: true;
  supabaseAdmin: SupabaseClient;
  supabaseAnon: SupabaseClient | null;
} | {
  ok: false;
  error: string;
} {
  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '').trim();
  const serviceRoleKey = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
  const anonKey = (Deno.env.get('SUPABASE_ANON_KEY') || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      ok: false,
      error: 'Server-side Supabase credentials (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    };
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const supabaseAnon = anonKey
    ? createClient(supabaseUrl, anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

  return { ok: true, supabaseAdmin, supabaseAnon };
}

export async function authenticateRequestUser(
  req: Request,
  supabaseAdmin: SupabaseClient
): Promise<
  | { ok: true; user: User; normalizedEmail: string }
  | { ok: false; status: number; error: string }
> {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const jwt = match?.[1]?.trim();

  if (!jwt) {
    return { ok: false, status: 401, error: 'Missing Authorization bearer token.' };
  }

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(jwt);

  if (error || !user || !user.id || !user.email) {
    return { ok: false, status: 401, error: 'Invalid or expired authentication session.' };
  }

  if (!user.email_confirmed_at) {
    return {
      ok: false,
      status: 403,
      error: 'Your email address must be verified before performing this action.',
    };
  }

  return {
    ok: true,
    user,
    normalizedEmail: user.email.trim().toLowerCase(),
  };
}

export async function findAuthUserByEmail(
  supabaseAdmin: SupabaseClient,
  normalizedEmail: string
): Promise<User | null> {
  // Check profiles table first for fast lookup
  const { data: profileRow } = await supabaseAdmin
    .from('profiles')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle();

  if (profileRow?.id) {
    const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(profileRow.id);
    if (userRes?.user && userRes.user.email?.trim().toLowerCase() === normalizedEmail) {
      return userRes.user;
    }
  }

  // Fallback paginated lookup in auth.users (captures unconfirmed or profile-less Auth accounts)
  const perPage = 200;
  for (let page = 1; page <= 15; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users || data.users.length === 0) break;
    const found = data.users.find(
      (u) => (u.email || '').trim().toLowerCase() === normalizedEmail
    );
    if (found) return found;
    if (data.users.length < perPage) break;
  }

  return null;
}

export async function buildAuthUsersEmailMap(
  supabaseAdmin: SupabaseClient,
  emails: string[]
): Promise<Map<string, User>> {
  const targetSet = new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean));
  const result = new Map<string, User>();
  if (targetSet.size === 0) return result;

  const perPage = 200;
  for (let page = 1; page <= 15; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users || data.users.length === 0) break;
    for (const u of data.users) {
      const email = (u.email || '').trim().toLowerCase();
      if (targetSet.has(email)) {
        result.set(email, u);
      }
    }
    if (result.size >= targetSet.size || data.users.length < perPage) break;
  }

  return result;
}
