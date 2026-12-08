import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import NoteLive, { type NoteState } from "@/components/NoteLive";
import PhotoStrip from "@/components/PhotoStrip";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";

export default function NotePage({ params }: PageProps<"/note/[noteId]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6">
      <Suspense
        fallback={
          <>
            <Link href="/library" className="text-sm text-indigo-600">
              ← Back
            </Link>
            <Skeleton rows={3} />
          </>
        }
      >
        <NoteContent params={params} />
      </Suspense>
    </main>
  );
}

async function NoteContent({ params }: { params: PageProps<"/note/[noteId]">["params"] }) {
  const { noteId } = await params;
  const supabase = await createClient();
  const [{ data: note }, { data: classList }] = await Promise.all([
    supabase
    .from("notes")
    .select(
      "id, class_id, week_number, topic, content_md, status, error, updated_at, classes(name, emoji, color), note_photos(storage_path, position)",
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
      <Link href={`/class/${note.class_id}`} className="text-sm text-indigo-600">
        ← {cls ? `${cls.emoji} ${cls.name}` : "Back"}
      </Link>
      <p className="text-sm font-medium text-gray-500">
        {cls?.name} · Week {note.week_number}
        {note.topic ? ` · ${note.topic}` : ""}
      </p>
      <PhotoStrip urls={urls} />
      <NoteLive
        noteId={note.id}
        initial={initial}
        classes={(classList ?? []) as ClassRow[]}
        meta={{
          id: note.id,
          classId: note.class_id,
          weekNumber: note.week_number,
          topic: note.topic,
          photoPaths: paths,
        }}
      />
    </>
  );
}
