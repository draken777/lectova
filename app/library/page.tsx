import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";
import SnapButton from "@/components/SnapButton";
import Skeleton from "@/components/Skeleton";
import Logo from "@/components/Logo";
import { TopBar } from "@/components/PageShell";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";
import AddClassCard from "@/components/AddClassCard";
import InstallBanner from "@/components/InstallBanner";
import { localParts, toMinutes, weekNumberFor, type AutosortSlot } from "@/lib/autosort";
import { classGradient } from "@/lib/classStyle";

type RecentNote = {
  id: string;
  topic: string | null;
  status: "processing" | "ready" | "failed";
  week_number: number;
  taken_at: string;
  classes: { name: string; color: string } | { name: string; color: string }[] | null;
};

// Home. The header and camera button show instantly; greeting, "on now", recent notes and classes stream in.
export default async function LibraryPage() {
  const t = getDict(await getLocale());
  return (
    <>
      <TopBar
        nav
        center={<Logo />}
        action={
          <Link
            href="/settings"
            prefetch // load Settings in the background so it opens instantly
            aria-label={t.home.settings}
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted active:bg-ink/5"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 13.5a7.6 7.6 0 000-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 00-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 007 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 000 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 002.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 002.6-1.5l2.4 1 2-3.4-2-1.6z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        }
      />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-2 pb-32 lg:max-w-7xl lg:px-8 lg:pt-8 lg:pb-16">
        <Suspense
          fallback={
            <>
              <div className="h-16 w-2/3 animate-pulse rounded-2xl bg-ink/[0.06]" />
              <Skeleton rows={4} />
            </>
          }
        >
          <HomeContent />
        </Suspense>
        <InstallBanner />
      </main>
      <SnapButton label={t.home.snap} />
    </>
  );
}

async function HomeContent() {
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const [classesRes, slotsRes, profileRes, recentRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji, notes(count)").order("created_at"),
    supabase.from("class_slots").select("class_id, weekday, start_time, end_time"),
    supabase.from("profiles").select("semester_start, timezone").maybeSingle(),
    supabase
      .from("notes")
      .select("id, topic, status, week_number, taken_at, classes(name, color)")
      .order("taken_at", { ascending: false })
      .limit(6), // phones show 3, wide screens 6
  ]);

  // Greeting, day and week in the student's own timezone.
  const now = new Date();
  const timezone = profileRes.data?.timezone ?? "Asia/Baku";
  const local = localParts(now, timezone);
  const hour = Math.floor(local.minutes / 60);
  const greeting = hour < 12 ? t.home.greetingMorning : hour < 18 ? t.home.greetingAfternoon : t.home.greetingEvening;
  let dayName = now.toLocaleDateString(intlLocale(locale), { weekday: "long", timeZone: timezone });
  dayName = dayName.charAt(0).toUpperCase() + dayName.slice(1);
  const semesterStart = profileRes.data?.semester_start;
  const kicker = semesterStart ? `${dayName} · ${t.common.week(weekNumberFor(semesterStart, local.date))}` : dayName;

  const header = (
    <div className="lv-rise">
      <p className="text-sm text-muted">{kicker}</p>
      <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight lg:text-[2.25rem]">{greeting}</h1>
    </div>
  );

  if (classesRes.error) {
    return (
      <>
        {header}
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{t.home.loadError}</p>
      </>
    );
  }
  const classes = (classesRes.data ?? []) as (ClassRow & { notes: { count: number }[] })[];

  // "On now" (from 15 min before start until the end), else the next class later today.
  const todaySlots = ((slotsRes.data ?? []) as AutosortSlot[])
    .filter((s) => s.weekday === local.weekday && classes.some((c) => c.id === s.class_id))
    .sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));
  const current = todaySlots.find(
    (s) => local.minutes >= toMinutes(s.start_time) - 15 && local.minutes <= toMinutes(s.end_time),
  );
  const next = current ? undefined : todaySlots.find((s) => toMinutes(s.start_time) > local.minutes);
  const slot = current ?? next;
  const slotClass = slot && classes.find((c) => c.id === slot.class_id);

  const recent = (recentRes.data ?? []) as RecentNote[];

  if (classes.length === 0) {
    return (
      <>
        {header}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-brand-200 bg-surface/70 px-6 py-10 text-center lg:mx-auto lg:w-full lg:max-w-lg lg:py-14">
          <span className="text-4xl">📚</span>
          <p className="text-lg font-semibold text-ink">{t.home.noClasses}</p>
          <p className="text-sm text-muted">{t.home.noClassesText}</p>
          <div className="mt-2 w-full">
            <AddClassCard classCount={0} wide />
          </div>
        </div>
      </>
    );
  }
  const hasSide = Boolean(slot && slotClass) || recent.length > 0;
  const total = classes.reduce((sum, c) => sum + (c.notes?.[0]?.count ?? 0), 0);

  return (
    <>
      {/* Wide screens: greeting on the left, search on the right. */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
      {header}

      {total > 0 && (
        <Link
          href="/search"
          className="lv-rise flex h-11 lg:w-96 lg:shrink-0 lg:hover:border-brand-200 items-center gap-2.5 rounded-2xl border border-ink/5 bg-surface px-3.5 text-[15px] text-muted shadow-card active:bg-ink/[0.03]"
          style={{ animationDelay: "30ms" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
            <path d="M16 16l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {t.search.homeHint}
        </Link>
      )}
      </div>

      {/* Phones: one column. Wide screens: "on now" + recent on the left, classes on the right. */}
      <div className={`flex flex-col gap-5 ${hasSide ? "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8" : ""}`}>
      {hasSide && <div className="flex flex-col gap-5">

      {slot && slotClass && (
        <Link
          href={`/snap?classId=${slotClass.id}`}
          className="lv-rise relative flex items-center gap-3 overflow-hidden rounded-2xl py-3.5 pr-3.5 pl-4 text-white shadow-card transition active:scale-[0.98]"
          style={{ background: classGradient(slotClass.color), animationDelay: "60ms" }}
        >
          <span className="pointer-events-none absolute -top-8 -right-6 h-24 w-24 rounded-full bg-white/10" />
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-xl">
            {slotClass.emoji}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold tracking-[0.07em] text-white/85 uppercase">
              {current ? t.home.onNow(slot.end_time.slice(0, 5)) : t.home.laterToday(slot.start_time.slice(0, 5))}
            </span>
            <span className="block truncate text-[17px] font-bold">{slotClass.name}</span>
          </span>
          <span
            className="relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold"
            style={{ color: `color-mix(in oklab, ${slotClass.color} 75%, black)` }}
          >
            <CameraIcon />
            {t.home.snapShort}
          </span>
        </Link>
      )}

      {recent.length > 0 && (
        <section className="lv-rise flex flex-col gap-2" style={{ animationDelay: "120ms" }}>
          <h2 className="px-0.5 text-xs font-bold tracking-[0.08em] text-muted uppercase">{t.home.recent}</h2>
          <ul className="flex flex-col overflow-hidden rounded-2xl border border-ink/5 bg-surface shadow-card">
            {recent.map((n, i) => {
              const cls = Array.isArray(n.classes) ? n.classes[0] : n.classes;
              return (
                <li key={n.id} className={`${i > 0 ? "border-t border-ink/5" : ""} ${i >= 3 ? "hidden lg:block" : ""}`}>
                  <Link href={`/note/${n.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-ink/[0.03] lg:gap-4 lg:px-5 lg:py-4 lg:hover:bg-ink/[0.02]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cls?.color ?? "#64748b" }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {n.topic || (n.status === "processing" ? t.classPage.reading : t.classPage.untitled)}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {[cls?.name, t.common.week(n.week_number), shortDay(n.taken_at, locale, timezone)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <Chevron />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      </div>}

      <section className="flex flex-col gap-2">
        <h2 className="lv-rise px-0.5 text-xs font-bold tracking-[0.08em] text-muted uppercase" style={{ animationDelay: "180ms" }}>
          {t.home.classes}
        </h2>
        <ul className={`grid grid-cols-2 gap-2.5 lg:gap-4 ${hasSide ? "xl:grid-cols-3" : "lg:grid-cols-4"}`}>
          {classes.map((c, i) => {
            const count = c.notes?.[0]?.count ?? 0;
            return (
              <li key={c.id} className="lv-rise" style={{ animationDelay: `${200 + Math.min(i, 8) * 50}ms` }}>
                <Link
                  href={`/class/${c.id}`}
                  className="relative flex h-[72px] items-center gap-2.5 overflow-hidden rounded-2xl px-3 text-white shadow-card transition active:scale-[0.97] lg:h-40 lg:flex-col lg:items-start lg:justify-between lg:p-5 lg:hover:-translate-y-0.5 lg:hover:shadow-lg"
                  style={{ background: classGradient(c.color) }}
                >
                  <span className="pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-xl lg:h-12 lg:w-12 lg:text-2xl">
                    {c.emoji}
                  </span>
                  <span className="min-w-0 lg:w-full">
                    <span className="block truncate text-[15px] leading-snug font-semibold lg:text-lg">{c.name}</span>
                    <span className="block text-xs font-medium text-white/80 lg:text-sm">{t.common.notesCount(count)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li className="lv-rise col-span-full lg:col-span-1" style={{ animationDelay: `${200 + Math.min(classes.length, 8) * 50}ms` }}>
            <AddClassCard classCount={classes.length} wide tileOnDesktop />
          </li>
        </ul>
        <Link
          href="/groups"
          className="lv-rise mt-1 flex items-center gap-3 rounded-2xl border border-ink/5 bg-surface px-4 py-3 shadow-card active:bg-ink/[0.03] lg:hover:border-brand-200"
          style={{ animationDelay: `${250 + Math.min(classes.length, 8) * 50}ms` }}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl" aria-hidden>
            👥
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t.groups.title}</span>
            <span className="block truncate text-xs text-muted">{t.groups.homeText}</span>
          </span>
          <Chevron />
        </Link>
        {total > 0 && (
          <Link
            href="/exam"
            className="lv-rise flex items-center gap-3 rounded-2xl border border-ink/5 bg-surface px-4 py-3 shadow-card active:bg-ink/[0.03] lg:hover:border-brand-200"
            style={{ animationDelay: `${280 + Math.min(classes.length, 8) * 50}ms` }}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl" aria-hidden>
              🎯
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t.exam.title}</span>
              <span className="block truncate text-xs text-muted">{t.exam.homeText}</span>
            </span>
            <Chevron />
          </Link>
        )}
      </section>

      {total === 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-4 lg:col-span-full">
          <span className="text-2xl">💡</span>
          <p className="text-sm text-ink/80">{t.home.tip}</p>
        </div>
      )}
      </div>
    </>
  );
}

/** "Today" style short day in the student's timezone, e.g. "Tue 2 Dec". */
function shortDay(iso: string, locale: Parameters<typeof intlLocale>[0], timeZone: string) {
  return new Date(iso).toLocaleDateString(intlLocale(locale), { weekday: "short", day: "numeric", month: "short", timeZone });
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink/25">
      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 8.5A2.5 2.5 0 016.5 6h1.2l1.1-1.6A1 1 0 019.6 4h4.8a1 1 0 01.8.4L16.3 6h1.2A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5v-8z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12.5" r="3.3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
