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

type NoteListItem = {
  id: string;
  week_number: number;
  topic: string | null;
  status: "processing" | "ready" | "failed";
  taken_at: string;
};

// Class page: notes grouped by week, newest week first.
export default async function ClassPage({ params }: PageProps<"/class/[classId]">) {
  const t = getDict(await getLocale());
  return (
    <>
      <TopBar backHref="/library" backLabel={t.classPage.back} />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-2 pb-32">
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
  const [classRes, notesRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").eq("id", classId).maybeSingle(),
    supabase
      .from("notes")
      .select("id, week_number, topic, status, taken_at")
      .eq("class_id", classId)
      .order("week_number", { ascending: false })
      .order("taken_at", { ascending: false }),
  ]);
  if (!classRes.data) notFound();
  const c = classRes.data as ClassRow;
  const notes = (notesRes.data ?? []) as NoteListItem[];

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
          <h1 className="truncate text-[1.75rem] leading-tight font-bold tracking-tight">{c.name}</h1>
          <p className="text-sm text-muted">
            {t.common.notesCount(notes.length)}
            {weeks.size > 0 && ` · ${t.common.weeksCount(weeks.size)}`}
          </p>
        </div>
        <ClassMenu cls={c} noteCount={notes.length} />
      </div>

      {notesRes.error && (
        <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          {t.classPage.loadError}
        </p>
      )}

      {notes.length === 0 && !notesRes.error && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/15 bg-white/60 px-6 py-10 text-center">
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
          </h2>
          <ul className="flex flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-card">
            {items.map((n, i) => (
              <li key={n.id} className={i > 0 ? "border-t border-black/5" : ""}>
                <Link href={`/note/${n.id}`} className="flex items-center gap-3 px-4 py-3.5 active:bg-black/[0.03]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {n.topic || (n.status === "processing" ? t.classPage.reading : t.classPage.untitled)}
                    </span>
                    <span className="text-xs text-muted">
                      {new Date(n.taken_at).toLocaleDateString(intlLocale(locale), {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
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
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden className="text-black/25">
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
