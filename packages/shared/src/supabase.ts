export interface PublicSupabaseEnv {
  url: string;
  anonKey: string;
}

export function getPublicSupabaseEnv(env: {
  url?: string;
  anonKey?: string;
}): PublicSupabaseEnv {
  const url = env.url?.trim();
  const anonKey = env.anonKey?.trim();
  if (!url || !anonKey) {
    throw new Error(
      "Manglende Supabase-konfiguration. Sæt NEXT_PUBLIC_SUPABASE_URL og NEXT_PUBLIC_SUPABASE_ANON_KEY i .env.local (kør supabase start lokalt)."
    );
  }
  return { url, anonKey };
}
