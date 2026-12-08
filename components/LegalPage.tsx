import { Fragment } from "react";
import { TopBar } from "@/components/PageShell";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { getLocale } from "@/lib/i18n/server";
import { getDict } from "@/lib/i18n";
import { LEGAL_DATE, type LegalDoc } from "@/lib/i18n/legal";
import type { Locale } from "@/lib/i18n";

// TODO(Kamran): put your real contact email here.
export const CONTACT_EMAIL = "your-email@example.com";

/** Turns "{email}" in the text into a mailto link. */
function withEmail(text: string) {
  return text.split("{email}").map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>}
      {part}
    </Fragment>
  ));
}

/** Privacy Policy / Terms page in the visitor's language. */
export default async function LegalPage({ docs }: { docs: Record<Locale, LegalDoc> }) {
  const locale = await getLocale();
  const doc = docs[locale];
  return (
    <>
      <TopBar backHref="/" backLabel={getDict(locale).auth.home} action={<LocaleSwitcher compact />} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 pt-2 pb-12 text-[15px] leading-relaxed text-ink/90 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-brand-600">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">{doc.title}</h1>
        <p className="text-sm text-muted">
          {doc.updated}: {LEGAL_DATE[locale]}
        </p>
        {doc.sections.map((s, i) => (
          <Fragment key={i}>
            {s.heading && <h2>{s.heading}</h2>}
            {s.blocks.map((b, j) =>
              typeof b === "string" ? (
                <p key={j}>{withEmail(b)}</p>
              ) : (
                <ul key={j}>
                  {b.map((li, k) => (
                    <li key={k}>{withEmail(li)}</li>
                  ))}
                </ul>
              ),
            )}
          </Fragment>
        ))}
      </main>
    </>
  );
}
