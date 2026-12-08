"use client";

import { useT } from "@/components/I18nProvider";

/** Shown while the AI reads the board photos. */
export default function LoadingBoard() {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-black/5 bg-white px-6 py-10 text-center shadow-card">
      <div className="relative h-20 w-32 rounded-xl bg-board shadow-inner ring-4 ring-[#c9a46a]">
        <div className="absolute top-4 left-4 h-1.5 w-20 animate-pulse rounded-full bg-white/85" />
        <div className="absolute top-8 left-4 h-1.5 w-14 animate-pulse rounded-full bg-white/60 [animation-delay:200ms]" />
        <div className="absolute top-12 left-4 h-1.5 w-16 animate-pulse rounded-full bg-white/40 [animation-delay:400ms]" />
        <div className="absolute -bottom-2 right-4 h-1.5 w-6 rounded-full bg-white shadow" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold text-ink">{t.note.readingTitle}</p>
        <p className="text-sm text-muted">{t.note.readingText}</p>
      </div>
    </div>
  );
}
