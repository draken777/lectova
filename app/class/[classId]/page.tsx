import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import SnapButton from "@/components/SnapButton";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";

type NoteListItem = {
  id: string;
  week_number: number;
  topic: string | null;
  status: "processing" | "ready" | "failed";
  taken_at: string;
};

// Class page: notes grouped by week, newest week first.
export default function ClassPage({ params }: PageProps<"/class/[classId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6 pb-28">
      <Link href="/library" className="text-sm text-indigo-600">
        ← Back
      </Link>
      <Suspense fallback={<Skeleton rows={3} />}>
        <ClassContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClassContent({ params }: { params: PageProps<"/class/[classId]">["params"] }) {
  const { classId } = await params;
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
      <h1 className="text-2xl font-bold">
        {c.emoji} {c.name}
      </h1>
      {notesRes.error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          Couldn&apos;t load notes. Check your internet and refresh.
        </p>
      )}
      {notes.length === 0 && !notesRes.error && (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-sm">
          <span className="text-4xl">📸</span>
          <p className="font-semibold">No notes yet</p>
          <p className="text-sm text-gray-500">Snap the board in your next {c.name} lecture.</p>
          <Link
            href={`/snap?classId=${c.id}`}
            className="rounded-xl px-4 py-3 font-semibold text-white"
            style={{ backgroundColor: c.color }}
          >
            Snap a board for {c.name}
          </Link>
        </div>
      )}
      {[...weeks.entries()].map(([week, items]) => (
        <section key={week} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">Week {week}</h2>
          <ul className="flex flex-col gap-2">
            {items.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/note/${n.id}`}
                  className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm"
                  style={{ borderLeft: `5px solid ${c.color}` }}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {n.topic || (n.status === "processing" ? "Reading the board…" : "Untitled note")}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(n.taken_at).toLocaleDateString(undefined, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </span>
                  {n.status === "processing" && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Working…</span>
                  )}
                  {n.status === "failed" && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">Failed</span>
                  )}
                  <span className="text-gray-300">›</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <SnapButton classId={c.id} />
    </>
  );
}
