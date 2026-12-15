import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import { TopBar } from "@/components/PageShell";
import NoteLive, { type NoteState } from "@/components/NoteLive";
import NoteView from "@/components/NoteView";
import PhotoStrip from "@/components/PhotoStrip";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow, GroupRow } from "@/lib/types";
import { toNoteLanguage } from "@/lib/language";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";

export default async function NotePage({ params }: PageProps<"/note/[noteId]">) {
  const t = getDict(await getLocale());
  return (
    <Suspense
      fallback={
        <>
          <TopBar backHref="/library" backLabel={t.classPage.back} nav />
          <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-10 lg:max-w-3xl lg:px-8 lg:pt-8">
            <Skeleton rows={3} />
          </main>
        </>
      }
    >
      <NoteContent params={params} />
    </Suspense>
  );
}

async function NoteContent({ params }: { params: PageProps<"/note/[noteId]">["params"] }) {
  const { noteId } = await params;
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const [{ data: note }, { data: classList }, { data: groupList }] = await Promise.all([
    supabase
    .from("notes")
    .select(
      // "*" (not a column list) so the page still loads before the language column exists.
      "*, classes(name, emoji, color), note_photos(storage_path, position)",
    )
    .eq("id", noteId)
    .maybeSingle(),
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    supabase.from("groups").select("id, name, code").order("created_at", { ascending: false }),
  ]);
  // Not yours: it may be a classmate's note in one of your groups (read-only).
  if (!note) return <GroupNoteContent noteId={noteId} />;
  const groups = (groupList ?? []) as GroupRow[];
  const groupId = (note as { group_id?: string | null }).group_id ?? null;
  const group = groups.find((g) => g.id === groupId);

  const cls = (Array.isArray(note.classes) ? note.classes[0] : note.classes) as
    | { name: string; emoji: string; color: string }
    | null;
  const paths = [...(note.note_photos ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((p) => p.storage_path);
  const { data: signed } = paths.length
    ? await supabase.storage.from("board-photos").createSignedUrls(paths, 60 * 60)
    : { data: [] };
  const urls = (signed ?? []).flatMap((s) => (s.signedUrl ? [s.signedUrl] : []));

  const initial: NoteState = {
    status: note.status as NoteState["status"],
    content_md: note.content_md,
    topic: note.topic,
    error: note.error,
    updated_at: note.updated_at,
  };

  return (
    <>
      <TopBar backHref={`/class/${note.class_id}`} backLabel={cls?.name ?? t.common.back} nav />
      {/* Wide screens: the note at a comfortable reading width, board photos in a panel on the right. */}
      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-32 print:block print:max-w-none print:pb-0 lg:px-8 lg:pt-8 ${
          urls.length ? "lg:grid lg:max-w-7xl lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-12" : "lg:max-w-3xl"
        }`}
      >
      <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
          {cls && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white"
              style={{ backgroundColor: cls.color }}
            >
              <span aria-hidden>{cls.emoji}</span>
              {cls.name}
            </span>
          )}
          <span className="rounded-full bg-ink/[0.05] px-2.5 py-1 text-muted">
            {t.common.week(note.week_number)} ·{" "}
            {new Date(note.taken_at).toLocaleDateString(intlLocale(locale), { weekday: "short", day: "numeric", month: "short" })}
          </span>
          {group && (
            <Link href={`/groups/${group.id}`} className="rounded-full bg-brand-50 px-2.5 py-1 text-accent print:hidden">
              {t.groups.inGroup(group.name)}
            </Link>
          )}
        </div>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink lg:text-[2rem]">
          {note.topic ?? (note.status === "processing" ? t.note.newNote : t.note.untitled)}
        </h1>
      </header>
      <PhotoStrip urls={urls} className="lg:hidden" />
      <NoteLive
        noteId={note.id}
        initial={initial}
        classes={(classList ?? []) as ClassRow[]}
        groups={groups}
        rendered={note.content_md ? <NoteView markdown={note.content_md} hideTitle /> : undefined}
        meta={{
          id: note.id,
          classId: note.class_id,
          weekNumber: note.week_number,
          topic: note.topic,
          photoPaths: paths,
          language: toNoteLanguage((note as { language?: string }).language),
          shareId: (note as { share_id?: string | null }).share_id ?? null,
          groupId,
        }}
      />
      </div>
      <PhotoPanel urls={urls} title={t.note.photosCount(urls.length)} photoLabel={t.note.photo} />
      </main>
    </>
  );
}

/** Wide screens: board photos in a sticky panel on the right of the note. */
function PhotoPanel({ urls, title, photoLabel }: { urls: string[]; title: string; photoLabel: (n: number) => string }) {
  if (urls.length === 0) return null;
  return (
    <aside className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] flex-col gap-3 overflow-y-auto pb-2 print:hidden lg:flex">
      <h2 className="text-xs font-bold tracking-[0.08em] text-muted uppercase">{title}</h2>
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="block transition hover:opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
          <img
            src={url}
            alt={photoLabel(i + 1)}
            loading="lazy"
            className="w-full rounded-xl bg-ink/5 object-cover shadow-card ring-1 ring-ink/5"
          />
        </a>
      ))}
    </aside>
  );
}

/** A classmate's note in one of your groups: same layout, read-only, no actions. */
async function GroupNoteContent({ noteId }: { noteId: string }) {
  const locale = await getLocale();
  const t = getDict(locale);
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_group_note", { p_note_id: noteId });
  const note = ((data ?? []) as {
    group_id: string;
    group_name: string;
    topic: string | null;
    content_md: string | null;
    week_number: number;
    taken_at: string;
    author_name: string | null;
    class_name: string;
    class_emoji: string;
    class_color: string;
    photo_paths: string[];
  }[])[0];
  if (!note || !note.content_md) notFound();

  // Group members may sign URLs for these photos (storage policy "read group board photos").
  const { data: signed } = note.photo_paths.length
    ? await supabase.storage.from("board-photos").createSignedUrls(note.photo_paths, 60 * 60)
    : { data: [] };
  const urls = (signed ?? []).flatMap((s) => (s.signedUrl ? [s.signedUrl] : []));

  return (
    <>
      <TopBar backHref={`/groups/${note.group_id}`} backLabel={note.group_name} nav />
      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-16 print:block print:max-w-none print:pb-0 lg:px-8 lg:pt-8 ${
          urls.length ? "lg:grid lg:max-w-7xl lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-12" : "lg:max-w-3xl"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white" style={{ backgroundColor: note.class_color }}>
                <span aria-hidden>{note.class_emoji}</span>
                {note.class_name}
              </span>
              <span className="rounded-full bg-ink/[0.05] px-2.5 py-1 text-muted">
                {t.common.week(note.week_number)} ·{" "}
                {new Date(note.taken_at).toLocaleDateString(intlLocale(locale), { weekday: "short", day: "numeric", month: "short" })}
              </span>
              <Link href={`/groups/${note.group_id}`} className="rounded-full bg-brand-50 px-2.5 py-1 text-accent print:hidden">
                {t.groups.inGroup(note.group_name)}
              </Link>
            </div>
            <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink lg:text-[2rem]">{note.topic ?? t.note.untitled}</h1>
            <p className="text-xs text-muted print:hidden">{t.groups.sharedBy(note.author_name || t.groups.classmate)}</p>
          </header>
          <PhotoStrip urls={urls} className="lg:hidden" />
          <NoteView markdown={note.content_md} hideTitle />
        </div>
        <PhotoPanel urls={urls} title={t.note.photosCount(urls.length)} photoLabel={t.note.photo} />
      </main>
    </>
  );
}
