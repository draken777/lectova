"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

export type AuthState = { error?: string; message?: string };

function readForm(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readForm(formData);
  const t = (await getT()).auth;
  if (!email || !password) return { error: t.needEmailPassword };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: t.confirmEmailFirst };
    }
    return { error: t.wrongPassword };
  }
  redirect("/library");
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = readForm(formData);
  const t = (await getT()).auth;
  if (!email || !password) return { error: t.needEmailPassword };
  if (password.length < 6) return { error: t.passwordShort };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback?next=/onboarding` },
  });
  if (error) {
    if (error.code === "user_already_exists") {
      return { error: t.emailTaken };
    }
    // Supabase's email sender hit its hourly limit. Google sign-in sends no email, so it still works.
    if (error.code === "over_email_send_rate_limit") {
      return { error: t.emailLimit };
    }
    return { error: error.message || t.signupFailed };
  }
  // If email confirmation is turned off in Supabase, we get a session right away.
  if (data.session) redirect("/onboarding");
  return { message: t.checkEmail };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
