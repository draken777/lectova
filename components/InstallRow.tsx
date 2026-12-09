"use client";

import { useState } from "react";
import { card } from "@/components/ui";
import { useT } from "@/components/I18nProvider";
import IosInstallSheet from "@/components/IosInstallSheet";
import { promptInstall, useInstallMode } from "@/lib/install";

/** Settings row: install any time, even after "Not now" on the home banner. */
export default function InstallRow() {
  const t = useT().install;
  const mode = useInstallMode();
  const [sheet, setSheet] = useState(false);
  if (mode === null) return null;

  if (mode === "installed") {
    return <p className={`${card} p-4 text-[15px] text-ink`}>{t.installed}</p>;
  }
  return (
    <>
      <button
        type="button"
        onClick={() => (mode === "prompt" ? void promptInstall() : setSheet(true))}
        className={`${card} flex items-center gap-3 p-3.5 text-left active:bg-black/[0.03]`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg" />
        <span className="flex-1 text-[15px] font-medium text-ink">{t.settingsRow}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-black/25">
          <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {sheet && <IosInstallSheet ios={mode === "ios"} onClose={() => setSheet(false)} />}
    </>
  );
}
