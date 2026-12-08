import Link from "next/link";
import Logo from "@/components/Logo";
import { primaryButton, secondaryButton } from "@/components/ui";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { getT } from "@/lib/i18n/server";


// Landing page. Polished further on Day 3.
export default async function LandingPage() {
  const t = (await getT()).landing;
  const STEPS = [
    { icon: "📸", title: t.step1Title, text: t.step1Text },
    { icon: "✨", title: t.step2Title, text: t.step2Text },
    { icon: "🗂️", title: t.step3Title, text: t.step3Text },
  ];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-6 pb-10">
      <div className="flex items-center justify-between">
        <Logo />
        <LocaleSwitcher compact />
      </div>

      <section className="flex flex-col gap-4">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-tight text-ink">
          {t.titleA}
          <br />
          <span className="text-brand-600">{t.titleB}</span>
        </h1>
        <p className="text-[17px] text-muted">
          {t.subtitle}
        </p>
      </section>

      {/* A small chalkboard → note illustration */}
      <div className="relative">
        <div className="rounded-2xl bg-board p-4 shadow-card ring-4 ring-[#c9a46a]">
          <p className="font-mono text-sm text-white/85">F = ma</p>
          <p className="mt-1 font-mono text-sm text-white/60">v = v₀ + at  ...</p>
          <div className="mt-3 h-1.5 w-2/3 rounded-full bg-white/25" />
        </div>
        <div className="-mt-6 ml-10 rounded-2xl border border-black/5 bg-white p-4 shadow-card">
          <p className="text-[11px] font-semibold tracking-wider text-brand-600 uppercase">{t.demoLabel}</p>
          <p className="mt-1 font-semibold text-ink">{t.demoTitle}</p>
          <p className="mt-1 text-sm text-muted">{t.demoText}</p>
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {STEPS.map((s) => (
          <li key={s.title} className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-card">
              {s.icon}
            </span>
            <div>
              <p className="font-semibold text-ink">{s.title}</p>
              <p className="text-sm text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3">
        <Link href="/signup" className={`${primaryButton} h-14 text-lg shadow-float`}>
          {t.start}
        </Link>
        <Link href="/login" className={secondaryButton}>
          {t.login}
        </Link>
      </div>

      <footer className="flex justify-center gap-4 text-xs text-muted">
        <Link href="/privacy">{t.privacy}</Link>
        <span aria-hidden>·</span>
        <Link href="/terms">{t.terms}</Link>
      </footer>
    </main>
  );
}
