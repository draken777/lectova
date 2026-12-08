"use client";

import { LOCALES } from "@/lib/i18n";
import { useLocale, useSetLocale } from "@/components/I18nProvider";

/** App language picker. "compact" = EN · AZ · RU pills for top bars; full = names, for Settings. */
export default function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const setLocale = useSetLocale();
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={`grid grid-cols-3 gap-1 rounded-xl bg-black/[0.05] p-1 ${compact ? "w-[8.5rem]" : ""}`}
    >
      {LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          role="radio"
          aria-checked={locale === l.code}
          onClick={() => setLocale(l.code)}
          className={`rounded-lg font-semibold transition ${compact ? "h-8 text-xs" : "h-10 text-sm"} ${
            locale === l.code ? "bg-white text-ink shadow-sm" : "text-muted"
          }`}
        >
          {compact ? l.short : l.label}
        </button>
      ))}
    </div>
  );
}
