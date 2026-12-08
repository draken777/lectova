import type { ReactNode } from "react";
import { TopBar } from "@/components/PageShell";

// TODO(Kamran): put your real contact email here.
export const CONTACT_EMAIL = "your-email@example.com";
export const UPDATED = "December 8, 2026";

/** Simple frame for the Privacy Policy and Terms pages. */
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <TopBar backHref="/" backLabel="Home" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 pt-2 pb-12 text-[15px] leading-relaxed text-ink/90 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-brand-600">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-sm text-muted">Last updated: {UPDATED}</p>
        {children}
      </main>
    </>
  );
}
