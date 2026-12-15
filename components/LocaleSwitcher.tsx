"use client";

import { useState } from "react";
import { getDict, LOCALES, type Locale } from "@/lib/i18n";
import { useLocale, useSetLocale, useT } from "@/components/I18nProvider";
import Sheet from "@/components/Sheet";
import { primaryButton, secondaryButton } from "@/components/ui";

/**
 * App language picker. "compact" = EN · AZ · RU pills for top bars (switches straight away);
 * full = names, for Settings (asks "are you sure?" first).
 * While a switch is loading, the buttons are locked and a full-screen loader is shown.
 */
export default function LocaleSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale();
  const t = useT();
  const { setLocale, pending } = useSetLocale();
  const [asking, setAsking] = useState<Locale | null>(null);
  const [target, setTarget] = useState<Locale | null>(null);

  function switchTo(code: Locale) {
    setAsking(null);
    setTarget(code);
    setLocale(code);
  }

  function pick(code: Locale) {
    if (pending || code === locale) return;
    if (compact) switchTo(code);
    else setAsking(code);
  }

  const asked = LOCALES.find((l) => l.code === asking);

  return (
    <>
      <div
        role="radiogroup"
        aria-label="Language"
        aria-busy={pending}
        className={`grid grid-cols-3 gap-1 rounded-xl bg-ink/[0.05] p-1 ${compact ? "w-[8.5rem]" : ""}`}
      >
        {LOCALES.map((l) => (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={locale === l.code}
            disabled={pending}
            onClick={() => pick(l.code)}
            className={`rounded-lg font-semibold transition disabled:opacity-60 ${compact ? "h-8 text-xs" : "h-10 text-sm"} ${
              locale === l.code ? "bg-surface text-ink shadow-sm dark:bg-ink/15" : "text-muted"
            }`}
          >
            {compact ? l.short : l.label}
          </button>
        ))}
      </div>

      {asked && (
        <Sheet title={t.language.confirmTitle(asked.label)} onClose={() => setAsking(null)}>
          <p className="text-sm text-muted">{t.language.confirmText}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={secondaryButton} onClick={() => setAsking(null)}>
              {t.common.cancel}
            </button>
            <button type="button" className={primaryButton} onClick={() => switchTo(asked.code)}>
              {t.language.confirmButton}
            </button>
          </div>
        </Sheet>
      )}

      {pending && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-surface/80 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" aria-hidden />
          <p className="text-sm font-semibold text-ink">{getDict(target ?? locale).language.switching}</p>
        </div>
      )}
    </>
  );
}
