"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import IosInstallSheet from "@/components/IosInstallSheet";
import { promptInstall, rememberDismiss, useInstallMode, wasDismissedRecently } from "@/lib/install";

/** Small card on the home screen: "Get the Lectova app". Only where installing is possible,
 *  never once installed, and "Not now" hides it for 30 days. */
export default function InstallBanner() {
  const t = useT().install;
  const mode = useInstallMode();
  const [hidden, setHidden] = useState(true); // decided after mount (localStorage)
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    setHidden(wasDismissedRecently()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage is browser-only
  }, []);

  if (hidden || (mode !== "prompt" && mode !== "ios")) return null;

  const dismiss = () => {
    rememberDismiss();
    setHidden(true);
  };

  return (
    <>
      <div className="lv-rise relative flex items-start gap-3 rounded-2xl border border-brand-100 bg-white p-3.5 shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{t.title}</p>
          <p className="mt-0.5 text-sm leading-snug text-muted">{t.text}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => (mode === "prompt" ? void promptInstall() : setShowSteps(true))}
              className="h-9 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white active:bg-brand-700"
            >
              {mode === "prompt" ? t.button : t.howTo}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="h-9 rounded-full px-3 text-sm font-medium text-muted active:bg-black/5"
            >
              {t.later}
            </button>
          </div>
        </div>
      </div>
      {showSteps && <IosInstallSheet ios onClose={() => setShowSteps(false)} />}
    </>
  );
}
