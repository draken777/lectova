"use client";

import { useEffect } from "react";
import { useT } from "@/components/I18nProvider";

const DURATION_MS = 2300; // matches .lv-scan's fade-out in globals.css

/** Full-screen moment after a photo is added: corners lock onto it, "Board found", flash, fly into the tray. Tap to skip. */
export default function PhotoScan({ url, count, onDone }: { url: string; count: number; onDone: () => void }) {
  const t = useT();
  useEffect(() => {
    const timer = setTimeout(onDone, DURATION_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="lv-scan" onClick={onDone} aria-hidden>
      <div className="lv-scan-photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img src={url} alt="" />
        <span className="lv-scan-corner tl" />
        <span className="lv-scan-corner tr" />
        <span className="lv-scan-corner bl" />
        <span className="lv-scan-corner br" />
        <span className="lv-scan-pill">✓ {t.snap.boardFound}</span>
      </div>
      <div className="lv-scan-tray">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img src={url} alt="" />
      </div>
      <span className="lv-scan-badge">{count}</span>
      <div className="lv-scan-shutter" />
      <div className="lv-scan-flash" />
    </div>
  );
}
