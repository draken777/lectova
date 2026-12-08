"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthState } from "@/app/(auth)/actions";
import GoogleButton from "@/components/GoogleButton";
import { useT } from "@/components/I18nProvider";
import { card, errorText, inputClass, label, primaryButton } from "@/components/ui";

type Props = {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
};

/** Shared email + password form for the login and signup pages. */
export default function AuthForm({ mode, action }: Props) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, {});
  const isLogin = mode === "login";

  if (state.message) {
    return <p className="rounded-2xl border border-green-100 bg-green-50 p-4 text-green-800">{state.message}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className={`${card} flex flex-col gap-4 p-5`}>
      <GoogleButton />
      <div className="flex items-center gap-3 text-xs text-muted/70">
        <span className="h-px flex-1 bg-black/[0.08]" /> {t.auth.or} <span className="h-px flex-1 bg-black/[0.08]" />
      </div>
      <form action={formAction} className="flex flex-col gap-3">
        <label className={`${label} flex flex-col gap-1.5`}>
          {t.auth.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${inputClass} font-normal`}
          />
        </label>
        <label className={`${label} flex flex-col gap-1.5`}>
          {t.auth.password}
          <input
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            minLength={6}
            required
            className={`${inputClass} font-normal`}
          />
        </label>
        {state.error && <p className={errorText}>{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} mt-1`}
        >
          {pending ? t.auth.wait : isLogin ? t.auth.loginButton : t.auth.signupButton}
        </button>
      </form>
      </div>
      <p className="text-center text-sm text-muted">
        {isLogin ? t.auth.newHere : t.auth.haveAccount}
        <Link href={isLogin ? "/signup" : "/login"} className="font-semibold text-brand-600">
          {isLogin ? t.auth.createAccount : t.auth.loginButton}
        </Link>
      </p>
    </div>
  );
}
