"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";

// When each step starts (ms after the loader appears). The last one stays "in progress" until the note is ready.
const STARTS_AT = [0, 3000, 8000, 15000];

/** A little checklist that ticks along while the AI works, so the wait feels like progress. */
export default function LoadingSteps() {
  const t = useT();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timers = STARTS_AT.slice(1).map((ms, i) => setTimeout(() => setActive(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <ol className="mt-6 flex w-full max-w-xs flex-col gap-2.5 text-left">
      {t.note.loadingSteps.map((step, i) => {
        const done = i < active;
        const current = i === active;
        return (
          <li key={step} className="flex items-center gap-3 text-sm">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                done ? "bg-brand-600 text-white" : current ? "border-2 border-brand-500" : "border-2 border-line"
              }`}
              aria-hidden
            >
              {done ? "✓" : current ? <span className="lv-step-spin h-3 w-3 rounded-full border-2 border-brand-500 border-t-transparent" /> : null}
            </span>
            <span className={done ? "text-muted line-through decoration-black/20" : current ? "font-semibold text-ink" : "text-muted/70"}>
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
