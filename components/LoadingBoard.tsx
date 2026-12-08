"use client";

import { useT } from "@/components/I18nProvider";

// Chalk lines (top offset, width, brightness) written one after another while the AI works.
const LINES = [
  { top: 20, width: 130, tone: "bg-white/85" },
  { top: 42, width: 110, tone: "bg-white/85" },
  { top: 64, width: 140, tone: "bg-white/60" },
  { top: 86, width: 90, tone: "bg-white/45" },
];

/** Shown while the AI reads the board photos: a little chalkboard that writes itself (loops). */
export default function LoadingBoard() {
  const t = useT();
  return (
    <div className="lv-rise flex flex-col items-center px-4 pt-16 pb-10 text-center" role="status" aria-live="polite">
      <div
        className="relative h-[140px] w-[240px] rounded-[14px] border-8 border-[#c9a46a] bg-board shadow-[inset_0_2px_10px_rgb(0_0_0/0.3)]"
        aria-hidden
      >
        {LINES.map((l, i) => (
          <span
            key={i}
            className={`lv-chalk-line absolute left-4 h-[5px] rounded-full ${l.tone}`}
            style={{ top: l.top, width: l.width }}
          />
        ))}
        <span className="lv-chalk-stick absolute h-[7px] w-[22px] rounded-[3px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)]" />
      </div>
      <p className="mt-7 text-[19px] font-semibold text-ink">{t.note.readingTitle}</p>
      <p className="mt-1.5 max-w-xs text-sm text-muted">{t.note.readingText}</p>
    </div>
  );
}
