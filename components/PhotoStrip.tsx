"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";

/** Original board photos, folded into one small line so the note comes first.
 *  Tap the line to show them; tap a photo to open it full size (pinch to zoom). */
export default function PhotoStrip({ urls, className = "" }: { urls: string[]; className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  if (urls.length === 0) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`-ml-1 flex items-center gap-2 self-start rounded-full py-1 pr-2 pl-1 text-[13.5px] font-medium text-muted active:bg-black/5 print:hidden ${className}`}
      >
        <span className="flex">
          {urls.slice(0, 3).map((url, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL
            <img
              key={url}
              src={url}
              alt=""
              className={`h-7 w-9 rounded-md object-cover ring-2 ring-paper ${i > 0 ? "-ml-3.5" : ""}`}
            />
          ))}
        </span>
        {t.note.photosCount(urls.length)}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    );
  }

  return (
    <div className={`lv-rise -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 print:hidden ${className}`}>
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
          <img src={url} alt={t.note.photo(i + 1)} className="h-28 w-40 rounded-xl object-cover shadow-card ring-1 ring-black/5" />
        </a>
      ))}
    </div>
  );
}
