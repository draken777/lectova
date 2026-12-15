"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/components/I18nProvider";
import { readTheme, saveTheme, THEMES, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Settings: System · Light · Dark. Saved on this phone; switches instantly, no reload. */
export default function ThemeSwitcher() {
  const t = useT();
  // "system" on the server; the real choice once the page is in the browser.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);

  function pick(next: Theme) {
    saveTheme(next);
    listeners.forEach((l) => l());
  }

  return (
    <div role="radiogroup" aria-label={t.theme.title} className="grid grid-cols-3 gap-1 rounded-xl bg-ink/[0.05] p-1">
      {THEMES.map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={theme === code}
          onClick={() => pick(code)}
          className={`h-10 rounded-lg text-sm font-semibold transition ${
            theme === code ? "bg-surface text-ink shadow-sm dark:bg-ink/15" : "text-muted"
          }`}
        >
          {t.theme[code]}
        </button>
      ))}
    </div>
  );
}
