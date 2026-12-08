"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** "Continue with Google" — sends the user to Google, then back to /auth/callback. */
export default function GoogleButton() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/library` },
      });
      if (error) throw error;
    } catch {
      setError("Google sign-in isn't working right now. Try email and password.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold disabled:opacity-60"
      >
        <span aria-hidden className="text-lg font-bold text-blue-600">G</span>
        {loading ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
