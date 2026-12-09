"use client";

import Sheet from "@/components/Sheet";
import { primaryButton } from "@/components/ui";
import { useT } from "@/components/I18nProvider";

/** Step-by-step "Share → Add to Home Screen" for iPhone, or general help on other browsers. */
export default function IosInstallSheet({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  const t = useT().install;
  return (
    <Sheet title={ios ? t.iosTitle : t.otherTitle} onClose={onClose}>
      {ios ? (
        <ol className="flex flex-col gap-3">
          <Step n={1} icon={<ShareIcon />} text={t.iosStep1} />
          <Step n={2} icon={<PlusSquareIcon />} text={t.iosStep2} />
          <Step n={3} icon={<CheckIcon />} text={t.iosStep3} />
        </ol>
      ) : (
        <p className="text-[15px] leading-relaxed text-ink/80">{t.otherText}</p>
      )}
      <button type="button" onClick={onClose} className={primaryButton}>
        {t.close}
      </button>
    </Sheet>
  );
}

function Step({ n, icon, text }: { n: number; icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-paper p-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-card">
        {icon}
      </span>
      <span className="text-[15px] leading-snug text-ink">
        <span className="font-bold">{n}. </span>
        {text}
      </span>
    </li>
  );
}

function ShareIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 11H6.5A1.5 1.5 0 005 12.5v7A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5v-7a1.5 1.5 0 00-1.5-1.5H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PlusSquareIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M12 8.5v7M8.5 12h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
