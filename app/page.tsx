import Link from "next/link";
import Logo from "@/components/Logo";
import { primaryButton } from "@/components/ui";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { getT } from "@/lib/i18n/server";

// Landing page: headline, the main button right away, then a real board → note picture.
export default async function LandingPage() {
  const t = (await getT()).landing;
  // A shared note you picked as the example (Share → copy link → the part after /s/).
  const sampleId = process.env.SAMPLE_SHARE_ID?.trim();
  const steps = [t.short1, t.short2, t.short3];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-5 pb-8 lg:max-w-6xl lg:px-8">
      <div className="flex items-center justify-between gap-2">
        <Logo />
        <div className="flex items-center gap-1">
          <Link href="/login" className="rounded-full px-3 py-2 text-[15px] font-semibold text-brand-600 active:bg-brand-50">
            {t.login}
          </Link>
          <LocaleSwitcher compact />
        </div>
      </div>

      {/* Wide screens: headline on the left, the board → note picture on the right. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
      <section className="lv-rise flex flex-col gap-3 pt-2">
        <h1 className="text-[2.15rem] leading-[1.08] font-extrabold tracking-tight text-ink lg:text-[3.5rem]">
          {t.titleA}
          <br />
          <span className="text-brand-600">{t.titleB}</span>
        </h1>
        <p className="text-[16.5px] text-muted lg:max-w-md lg:text-xl">{t.subtitle}</p>
        <Link href="/signup" className={`${primaryButton} mt-2 h-14 text-lg shadow-float lg:mt-4 lg:self-start lg:px-10`}>
          {t.start}
        </Link>
      </section>

      <div className="flex flex-col gap-6">
      {/* Board photo → clean note */}
      <figure className="lv-rise flex items-center gap-2 px-1.5 py-1 lg:mx-auto lg:w-[25rem] lg:origin-center lg:scale-125" style={{ animationDelay: "120ms" }} aria-label={t.demoAlt}>
        <div className="relative h-44 w-[42%] shrink-0 -rotate-3 rounded-2xl bg-board p-3 shadow-card ring-4 ring-[#c9a46a]">
          <p className="font-serif text-[13px] text-white/90 italic">F = m·a</p>
          <p className="mt-1 font-serif text-[12px] text-white/70 italic">a = Δv / Δt</p>
          <div className="mt-3 h-1 w-3/4 rounded-full bg-white/35" />
          <div className="mt-2 h-1 w-1/2 rounded-full bg-white/25" />
          <div className="mt-2 h-1 w-2/3 rounded-full bg-white/25" />
          <p className="mt-3 font-serif text-[11px] text-white/60 italic">1 N = 1 kg·m/s²</p>
        </div>
        <span className="shrink-0 text-xl font-bold text-brand-500" aria-hidden>
          →
        </span>
        <div className="min-w-0 flex-1 rotate-[1.5deg] rounded-2xl border border-black/5 bg-white p-3 shadow-card">
          <p className="text-[9.5px] font-bold tracking-[0.08em] text-brand-600 uppercase">{t.demoLabel}</p>
          <p className="mt-0.5 text-[14px] leading-tight font-bold text-ink">{t.demoTitle}</p>
          <p className="my-2 text-center font-serif text-[17px] text-ink italic">F = m · a</p>
          <ul className="list-disc pl-4 text-[11.5px] leading-snug text-ink/80">
            <li>{t.demoText.replace(/…$/, "")}</li>
            <li>1 N = 1 kg·m/s²</li>
          </ul>
        </div>
      </figure>

      {sampleId && (
        <Link href={`/s/${encodeURIComponent(sampleId)}`} className="-mt-1 text-center text-[15px] font-semibold text-brand-600 lg:mt-8">
          👀 {t.sample} ›
        </Link>
      )}
      </div>
      </div>

      <ol className="grid grid-cols-3 gap-2 text-center lg:mx-auto lg:w-full lg:max-w-3xl lg:gap-8">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-col items-center gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-sm font-extrabold text-brand-600">
              {i + 1}
            </span>
            <span className="text-[13px] leading-tight font-semibold text-ink lg:text-[15px]">{s}</span>
          </li>
        ))}
      </ol>

      <footer className="mt-auto flex justify-center gap-4 pt-4 text-xs text-muted">
        <Link href="/privacy">{t.privacy}</Link>
        <span aria-hidden>·</span>
        <Link href="/terms">{t.terms}</Link>
      </footer>
    </main>
  );
}
