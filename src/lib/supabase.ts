import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function validateSupabaseEnv(url: string, anonKey: string): string | null {
  const missing: string[] = [];

  if (!url) {
    missing.push('VITE_SUPABASE_URL');
  }
  if (!anonKey) {
    missing.push('VITE_SUPABASE_ANON_KEY');
  }

  if (missing.length > 0) {
    return (
      `Missing Supabase environment variable(s): ${missing.join(', ')}. ` +
      'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable/anon key) in your environment configuration.'
    );
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return 'Invalid VITE_SUPABASE_URL: expected an http(s) Supabase project URL.';
    }
    if (
      parsedUrl.pathname !== '/' ||
      parsedUrl.search !== '' ||
      parsedUrl.hash !== '' ||
      url.includes('?') ||
      url.includes('#')
    ) {
      return (
        'Invalid VITE_SUPABASE_URL: must be the root Supabase Project URL ' +
        '(for example, https://your-project.supabase.co) without /rest/v1, /auth/v1, or other suffixes.'
      );
    }
  } catch {
    return 'Invalid VITE_SUPABASE_URL: value is not a valid URL.';
  }

  if (anonKey.startsWith('sb_secret_')) {
    return (
      'Invalid VITE_SUPABASE_ANON_KEY: detected a secret key prefix. ' +
      'Only the public/publishable Supabase key may be used on the frontend.'
    );
  }

  return null;
}

export const supabaseConfigError: string | null = validateSupabaseEnv(
  supabaseUrl,
  supabaseAnonKey
);

export const isSupabaseConfigured: boolean = supabaseConfigError === null;

if (supabaseConfigError) {
  console.error(`[Supabase] ${supabaseConfigError}`);
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ??
        'Supabase client is not configured. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.'
    );
  }
  return supabase;
}
