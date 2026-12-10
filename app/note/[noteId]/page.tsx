import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import { TopBar } from "@/components/PageShell";
import NoteLive, { type NoteState } from "@/components/NoteLive";
import NoteView from "@/components/NoteView";
import PhotoStrip from "@/components/PhotoStrip";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";
import { toNoteLanguage } from "@/lib/language";
import { getLocale } from "@/lib/i18n/server";
import { getDict, intlLocale } from "@/lib/i18n";

export default async function NotePage({ params }: PageProps<"/note/[noteId]">) {
  const t = getDict(await getLocale());
  return (
    <Suspense
      fallback={
        <>
          <TopBar backHref="/library" backLabel={t.classPage.back} />
          <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-10">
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
  const [{ data: note }, { data: classList }] = await Promise.all([
    supabase
    .from("notes")
    .select(
      // "*" (not a column list) so the page still loads before the language column exists.
      "*, classes(name, emoji, color), note_photos(storage_path, position)",
    )
    .eq("id", noteId)
    .maybeSingle(),
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
  ]);
  if (!note) notFound();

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
      <TopBar backHref={`/class/${note.class_id}`} backLabel={cls?.name ?? t.common.back} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-2 pb-32 print:pb-0">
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
          <span className="rounded-full bg-black/[0.05] px-2.5 py-1 text-muted">
            {t.common.week(note.week_number)} ·{" "}
            {new Date(note.taken_at).toLocaleDateString(intlLocale(locale), { weekday: "short", day: "numeric", month: "short" })}
          </span>
        </div>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight text-ink">
          {note.topic ?? (note.status === "processing" ? t.note.newNote : t.note.untitled)}
        </h1>
      </header>
      <PhotoStrip urls={urls} />
      <NoteLive
        noteId={note.id}
        initial={initial}
        classes={(classList ?? []) as ClassRow[]}
        rendered={note.content_md ? <NoteView markdown={note.content_md} hideTitle /> : undefined}
        meta={{
          id: note.id,
          classId: note.class_id,
          weekNumber: note.week_number,
          topic: note.topic,
          photoPaths: paths,
          language: toNoteLanguage((note as { language?: string }).language),
          shareId: (note as { share_id?: string | null }).share_id ?? null,
        }}
      />
      </main>
    </>
  );
}
