import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import SnapButton from "@/components/SnapButton";
import ClassMenu from "@/components/ClassMenu";
import { TopBar } from "@/components/PageShell";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";
import { localParts, weekNumberFor } from "@/lib/autosort";
import { previewText } from "@/lib/preview";

type NoteListItem = {
  id: string;
  week_number: number;
  topic: string | null;
  status: "processing" | "ready" | "failed";
  taken_at: string;
  content_md: string | null;
  note_photos: { storage_path: string; position: number }[] | null;
};

// Class page: notes grouped by week, newest week first.
export default async function ClassPage({ params }: PageProps<"/class/[classId]">) {
  const t = getDict(await getLocale());
  return (
    <>
      <TopBar backHref="/library" backLabel={t.classPage.back} nav />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-2 pb-32 lg:max-w-7xl lg:gap-7 lg:px-8 lg:pt-8">
        <Suspense fallback={<Skeleton rows={4} />}>
          <ClassContent params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function ClassContent({ params }: { params: PageProps<"/class/[classId]">["params"] }) {
  const { classId } = await params;
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const [classRes, notesRes, profileRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").eq("id", classId).maybeSingle(),
    supabase
      .from("notes")
      .select("id, week_number, topic, status, taken_at, content_md, note_photos(storage_path, position)")
      .eq("class_id", classId)
      .order("week_number", { ascending: false })
      .order("taken_at", { ascending: false }),
    supabase.from("profiles").select("semester_start, timezone").maybeSingle(),
  ]);
  if (!classRes.data) notFound();
  const c = classRes.data as ClassRow;
  const notes = (notesRes.data ?? []) as NoteListItem[];

  // First board photo of each note as a small thumbnail (one batch of signed URLs).
  const firstPhoto = new Map<string, string>();
  for (const n of notes) {
    const first = [...(n.note_photos ?? [])].sort((a, b) => a.position - b.position)[0];
    if (first) firstPhoto.set(n.id, first.storage_path);
  }
  const thumbs = new Map<string, string>();
  if (firstPhoto.size) {
    const paths = [...firstPhoto.values()];
    const { data: signed } = await supabase.storage.from("board-photos").createSignedUrls(paths, 60 * 60);
    const byPath = new Map((signed ?? []).flatMap((x) => (x.signedUrl && x.path ? [[x.path, x.signedUrl] as const] : [])));
    for (const [noteId, path] of firstPhoto) {
      const url = byPath.get(path);
      if (url) thumbs.set(noteId, url);
    }
  }

  // Week dates from the semester start, and which week is "this week".
  const semesterStart = profileRes.data?.semester_start as string | undefined;
  const timezone = profileRes.data?.timezone ?? "Asia/Baku";
  const thisWeek = semesterStart ? weekNumberFor(semesterStart, localParts(new Date(), timezone).date) : null;
  const dateFmt = new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", timeZone: "UTC" });
  const weekRange = (week: number) => {
    if (!semesterStart) return null;
    const start = new Date(Date.parse(`${semesterStart}T00:00:00Z`) + (week - 1) * 7 * 86_400_000);
    const end = new Date(start.getTime() + 6 * 86_400_000);
    return dateFmt.formatRange(start, end);
  };

  const weeks = new Map<number, NoteListItem[]>();
  for (const n of notes) weeks.set(n.week_number, [...(weeks.get(n.week_number) ?? []), n]);

  return (
    <>
      <div className="flex items-center gap-3">
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl shadow-card"
          style={{ background: `linear-gradient(145deg, ${c.color}, color-mix(in oklab, ${c.color} 70%, black))` }}
        >
          {c.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[1.75rem] leading-tight font-bold tracking-tight lg:text-[2.25rem]">{c.name}</h1>
          <p className="text-sm text-muted">
            {t.common.notesCount(notes.length)}
            {weeks.size > 0 && ` · ${t.common.weeksCount(weeks.size)}`}
          </p>
        </div>
        <ClassMenu cls={c} noteCount={notes.length} />
      </div>

      {notes.some((n) => n.status === "ready") && (
        <Link
          href={`/exam?class=${c.id}`}
          className="flex items-center gap-3 rounded-2xl border border-ink/5 bg-surface px-4 py-3 shadow-card active:bg-ink/[0.03] lg:max-w-md lg:hover:border-brand-200"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xl" aria-hidden>
            🎯
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t.exam.classButton}</span>
            <span className="block truncate text-xs text-muted">{t.exam.homeText}</span>
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-ink/25">
            <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      )}

      {notesRes.error && (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          {t.classPage.loadError}
        </p>
      )}

      {notes.length === 0 && !notesRes.error && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink/15 bg-surface/60 px-6 py-10 text-center">
          <span className="text-5xl">📸</span>
          <p className="text-lg font-semibold">{t.classPage.empty}</p>
          <p className="max-w-[16rem] text-sm text-muted">
            {t.classPage.emptyText(c.name)}
          </p>
        </div>
      )}

      {[...weeks.entries()].map(([week, items], wi) => (
        <section key={week} className="lv-rise flex flex-col gap-2" style={{ animationDelay: `${Math.min(wi, 6) * 70}ms` }}>
          <h2 className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-muted uppercase">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
            {t.common.week(week)}
            {weekRange(week) && <span className="font-semibold tracking-normal text-muted/60 normal-case">· {weekRange(week)}</span>}
            {week === thisWeek && (
              <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] tracking-[0.04em] text-accent">
                {t.classPage.thisWeek}
              </span>
            )}
          </h2>
          {/* Phones: one list card. Wide screens: a grid of note cards, two or three per row. */}
          <ul className="flex flex-col overflow-hidden rounded-2xl border border-ink/5 bg-surface shadow-card lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible xl:grid-cols-3 lg:border-0 lg:bg-transparent lg:shadow-none">
            {items.map((n, i) => (
              <li
                key={n.id}
                className={`${i > 0 ? "border-t border-ink/5" : ""} lg:overflow-hidden lg:rounded-2xl lg:border lg:border-ink/5 lg:bg-surface lg:shadow-card`}
              >
                <Link href={`/note/${n.id}`} className="flex items-center gap-3 px-3 py-3 active:bg-ink/[0.03] lg:h-full lg:hover:bg-ink/[0.02]">
                  {thumbs.get(n.id) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL
                    <img src={thumbs.get(n.id)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl bg-ink/5 object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-board text-xl" aria-hidden>
                      📝
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {n.topic || (n.status === "processing" ? t.classPage.reading : t.classPage.untitled)}
                    </span>
                    {n.status === "ready" && previewText(n.content_md, 120) && (
                      <span className="block truncate text-[13px] text-ink/60">{previewText(n.content_md, 120)}</span>
                    )}
                    <span className="block text-xs text-muted">
                      {new Date(n.taken_at).toLocaleDateString(intlLocale(locale), {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                      {(n.note_photos?.length ?? 0) > 0 && ` · ${t.classPage.photos(n.note_photos!.length)}`}
                    </span>
                  </span>
                  {n.status === "processing" && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
                      {t.classPage.working}
                    </span>
                  )}
                  {n.status === "failed" && (
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">{t.classPage.failed}</span>
                  )}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="text-ink/25">
                    <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <SnapButton classId={c.id} label={c.name.length > 14 ? t.classPage.snapForThis : t.classPage.snapFor(c.name)} />
    </>
  );
}
