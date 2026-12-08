// Supabase clients for Server Components, Server Actions and Route Handlers.
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClientRaw } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { getSupabaseEnv } from "@/lib/env";

/** Acts as the logged-in user (row-level security applies). Use this by default. */
export async function createClient() {
  const cookieStore = await cookies(); // first, so Next.js knows this page is per-user
  await io(); // Supabase reads the clock (Date.now) when loading the session
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Safe to ignore: proxy.ts refreshes the session on every request.
        }
      },
    },
  });
}

/**
 * Bypasses row-level security. Server only, and only after you have checked
 * that the logged-in user owns the data (e.g. downloading photos in /api/notes/generate).
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  return createAdminClientRaw(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
