import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@rc/shared";

export function createClient() {
  const { url, anonKey } = getPublicSupabaseEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  return createBrowserClient(url, anonKey);
}
