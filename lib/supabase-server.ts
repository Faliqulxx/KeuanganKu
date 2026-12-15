import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key);
}

export function getSupabaseServerClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serverSecret = process.env.FINMATE_SERVER_SECRET;

  if (!url || (!serviceRoleKey && !publishableKey)) {
    throw new Error(
      'Supabase environment variables belum dikonfigurasi di .env.local'
    );
  }

  const activeKey = serviceRoleKey || publishableKey!;
  const extraHeaders: Record<string, string> = {};
  if (!serviceRoleKey && serverSecret) {
    extraHeaders['x-finmate-server-key'] = serverSecret;
  }

  return createClient(url, activeKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: extraHeaders,
    },
  });
}
