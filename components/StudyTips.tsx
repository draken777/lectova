"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";

const ROTATE_MS = 7000;

/** Rotating study tips under the loader. Changes on its own every few seconds; tap for the next one. */
export default function StudyTips() {
  const t = useT();
  const tips = t.note.tips;
  // Start at a random tip so it's not always the same one (picked after mount to avoid a hydration mismatch).
  const [index, setIndex] = useState(0);
  // Bumped on every tap so the auto-rotate timer restarts and doesn't skip right after a tap.
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- random start must happen on the client only
    setIndex(Math.floor(Math.random() * tips.length));
  }, [tips.length]);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % tips.length), ROTATE_MS);
    return () => clearInterval(timer);
  }, [tips.length, taps]);

  return (
    <button
      type="button"
      onClick={() => {
        setIndex((i) => (i + 1) % tips.length);
        setTaps((n) => n + 1);
      }}
      aria-label={t.note.tipNext}
      className="mt-7 w-full max-w-xs rounded-2xl border border-black/5 bg-white p-4 text-left shadow-card transition active:scale-[0.98]"
    >
      <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-brand-600">
        {t.note.tipLabel}
        <span className="font-semibold normal-case tracking-normal text-muted">{t.note.tipNext} →</span>
      </span>
      <span key={index} className="lv-rise mt-2 block min-h-[3.75rem] text-[15px] leading-snug text-ink" aria-live="polite">
        {tips[index]}
      </span>
      <span className="mt-3 flex h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <span key={`${index}-${taps}`} className="lv-tip-timer h-full rounded-full bg-brand-300" style={{ animationDuration: `${ROTATE_MS}ms` }} />
      </span>
    </button>
  );
}
