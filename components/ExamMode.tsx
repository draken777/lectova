"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useT } from "@/components/I18nProvider";
import StudyTips from "@/components/StudyTips";
import { card, errorText, primaryButton, secondaryButton } from "@/components/ui";
import { intlLocale } from "@/lib/i18n";
import { examCacheKey, type ExamPack } from "@/lib/exam";

export type ExamClass = { id: string; name: string; color: string; emoji: string; weeks: number[] };

/** A finished pack as kept in this browser (localStorage), so reopening exam mode costs nothing. */
type Saved = { pack: ExamPack; trimmed: boolean; noteCount: number; at: string };

// Big formula/code renderer: only downloaded once a pack is on screen.
const ExamMarkdown = dynamic(() => import("@/components/ExamMarkdown"), {
  loading: () => <div className="h-24 animate-pulse rounded-xl bg-ink/[0.06]" />,
});

function readSaved(key: string): Saved | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

export default function ExamMode({
  classes,
  initialClassId,
  loadError,
}: {
  classes: ExamClass[];
  initialClassId: string | null;
  loadError: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const [classId, setClassId] = useState(initialClassId);
  const cls = classes.find((c) => c.id === classId) ?? null;
  const [weeks, setWeeks] = useState<number[]>(cls?.weeks ?? []);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const key = cls && weeks.length ? examCacheKey(cls.id, weeks) : null;

  // Show the pack made earlier for this class + weeks, if there is one.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable in the browser
    setSaved(key ? readSaved(key) : null);
  }, [key]);

  if (loadError) return <p className={errorText}>{t.home.loadError}</p>;
  if (!classes.some((c) => c.weeks.length > 0)) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink/15 bg-surface/60 px-6 py-10 text-center">
        <span className="text-5xl">📚</span>
        <p className="max-w-[18rem] text-sm text-muted">{t.exam.noClasses}</p>
      </div>
    );
  }

  function pickClass(c: ExamClass) {
    setClassId(c.id);
    setWeeks(c.weeks);
    setError(null);
  }

  function toggleWeek(w: number) {
    setWeeks((ws) => (ws.includes(w) ? ws.filter((x) => x !== w) : [...ws, w].sort((a, b) => a - b)));
    setError(null);
  }

  async function make() {
    if (!cls || !key) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exam", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ classId: cls.id, weeks }),
      });
      const body = (await res.json().catch(() => ({}))) as Partial<Saved> & { error?: string };
      if (!res.ok || !body.pack) {
        setError(body.error ?? t.exam.aiFailed);
        return;
      }
      const next: Saved = { pack: body.pack, trimmed: Boolean(body.trimmed), noteCount: body.noteCount ?? 0, at: new Date().toISOString() };
      setSaved(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // storage full or blocked: the pack still shows, it just isn't kept
      }
    } catch {
      setError(t.common.noInternet);
    } finally {
      setLoading(false);
    }
  }

  const chip = (active: boolean) =>
    `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-60 ${
      active ? "border-brand-500 bg-brand-50 text-accent-strong" : "border-ink/10 bg-surface text-ink/80"
    }`;

  return (
    <>
      <p className="text-sm text-muted">{t.exam.intro}</p>

      <section className="flex flex-col gap-2">
        <h2 className="text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.exam.pickClass}</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {classes.map((c) => (
            <button key={c.id} type="button" disabled={loading} onClick={() => pickClass(c)} className={chip(c.id === classId)}>
              <span aria-hidden>{c.emoji}</span>
              {c.name}
            </button>
          ))}
        </div>
      </section>

      {cls && cls.weeks.length === 0 && <p className="text-sm text-muted">{t.exam.noNotesYet(cls.name)}</p>}

      {cls && cls.weeks.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.exam.pickWeeks}</h2>
            <button
              type="button"
              disabled={loading}
              onClick={() => setWeeks(weeks.length === cls.weeks.length ? [] : cls.weeks)}
              className="text-sm font-semibold text-accent"
            >
              {weeks.length === cls.weeks.length ? t.exam.none : t.exam.all}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {cls.weeks.map((w) => (
              <button key={w} type="button" disabled={loading} onClick={() => toggleWeek(w)} className={chip(weeks.includes(w))} aria-pressed={weeks.includes(w)}>
                {t.common.week(w)}
              </button>
            ))}
          </div>
        </section>
      )}

      {cls && cls.weeks.length > 0 && !loading && (
        <button type="button" onClick={make} disabled={weeks.length === 0} className={saved ? secondaryButton : primaryButton}>
          {saved ? t.exam.remake : t.exam.make}
        </button>
      )}

      {error && <p className={errorText}>{error}</p>}

      {loading && (
        <div className="lv-rise flex flex-col items-center px-4 pt-6 pb-4 text-center" role="status" aria-live="polite">
          <span className="lv-step-spin h-10 w-10 rounded-full border-4 border-brand-500 border-t-transparent" aria-hidden />
          <p className="mt-5 text-[19px] font-semibold text-ink">{t.exam.makingTitle}</p>
          <p className="mt-1.5 max-w-xs text-sm text-muted">{t.exam.makingText}</p>
          <StudyTips />
        </div>
      )}

      {saved && !loading && <PackView key={saved.at} saved={saved} locale={intlLocale(locale)} />}
    </>
  );
}

function PackView({ saved, locale }: { saved: Saved; locale: string }) {
  const t = useT();
  const { pack } = saved;
  const [open, setOpen] = useState<Set<number>>(new Set());
  const allOpen = open.size === pack.questions.length;
  const when = new Date(saved.at).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  function toggle(i: number) {
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <div className="lv-rise flex flex-col gap-5">
      <p className="text-xs text-muted">{t.exam.madeFrom(saved.noteCount, when)}</p>
      {saved.trimmed && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{t.exam.trimmed}</p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">📝 {t.exam.summary}</h2>
        <div className={`${card} px-5 py-5`}>
          <ExamMarkdown markdown={pack.summary} />
        </div>
      </section>

      {pack.formulas && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">🧮 {t.exam.formulas}</h2>
          <div className={`${card} px-5 py-5`}>
            <ExamMarkdown markdown={pack.formulas} />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">🎯 {t.exam.questions}</h2>
          <button
            type="button"
            onClick={() => setOpen(allOpen ? new Set() : new Set(pack.questions.map((_, i) => i)))}
            className="shrink-0 text-sm font-semibold text-accent"
          >
            {allOpen ? t.exam.hideAll : t.exam.showAll}
          </button>
        </div>
        <p className="text-xs text-muted">{t.exam.questionsHint}</p>
        <ol className="flex flex-col gap-3">
          {pack.questions.map((q, i) => (
            <li key={i} className={`${card} flex flex-col gap-3 px-5 py-4`}>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-accent-strong">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 font-medium">
                  <ExamMarkdown markdown={q.question} />
                </div>
              </div>
              {open.has(i) && (
                <div className="rounded-xl bg-ink/[0.03] px-4 py-3">
                  <ExamMarkdown markdown={q.answer} />
                </div>
              )}
              <button type="button" onClick={() => toggle(i)} className="self-start text-sm font-semibold text-accent" aria-expanded={open.has(i)}>
                {open.has(i) ? t.exam.hideAnswer : t.exam.showAnswer}
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
