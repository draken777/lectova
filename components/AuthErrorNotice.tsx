"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function Notice() {
  const params = useSearchParams();
  if (params.get("error") !== "auth") return null;
  return (
    <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
      That sign-in link didn&apos;t work or has expired. Please try again.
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
