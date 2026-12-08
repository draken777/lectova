"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useT } from "@/components/I18nProvider";

function Notice() {
  const t = useT();
  const params = useSearchParams();
  if (params.get("error") !== "auth") return null;
  return (
    <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
      {t.auth.linkExpired}
    </p>
  );
}

/** Shows a friendly message when /auth/callback sends the user back with ?error=auth. */
export default function AuthErrorNotice() {
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}
