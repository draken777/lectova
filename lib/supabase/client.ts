// Supabase client for Client Components ("use client").
import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/env";

export function createClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createBrowserClient(url, anonKey);
}

/**
 * The logged-in user's id, or null. Reads the login token in the browser (getClaims)
 * instead of asking Supabase each time (getUser), so saving is one round trip faster.
 * Safe: the database's row-level security still checks every write.
 */
export async function currentUserId(supabase: ReturnType<typeof createClient>): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}
