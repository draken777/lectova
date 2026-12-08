"use client";

import { useT } from "@/components/I18nProvider";

// Chalk lines (top offset, width) written one after another while the AI works.
const LINES = [
  { top: 18, width: 120, tone: "bg-white/85" },
  { top: 38, width: 96, tone: "bg-white/75" },
  { top: 58, width: 128, tone: "bg-white/55" },
  { top: 78, width: 80, tone: "bg-white/45" },
];

/** Shown while the AI reads the board photos: a little chalkboard that writes itself. */
export default function LoadingBoard() {
  const t = useT();
  return (
    <div
      className="lv-rise flex flex-col items-center gap-5 rounded-2xl border border-black/5 bg-white px-6 py-10 text-center shadow-card"
      role="status"
      aria-live="polite"
    >
      <div className="relative h-28 w-48 rounded-xl bg-board shadow-inner ring-[6px] ring-[#c9a46a]" aria-hidden>
        {LINES.map((l, i) => (
          <span
            key={i}
            className={`lv-chalk-line absolute left-4 h-1.5 rounded-full ${l.tone}`}
            style={{ top: l.top, width: l.width }}
          />
        ))}
        <span className="lv-chalk-stick absolute h-1.5 w-5 rounded-sm bg-white shadow" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold text-ink">{t.note.readingTitle}</p>
        <p className="text-sm text-muted">{t.note.readingText}</p>
      </div>
    </div>
  );
}
