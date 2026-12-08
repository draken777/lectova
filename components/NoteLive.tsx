"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import LoadingBoard from "@/components/LoadingBoard";
import NoteView from "@/components/NoteView";
import { primaryButton } from "@/components/ui";

export type NoteState = {
  status: "processing" | "ready" | "failed";
  content_md: string | null;
  topic: string | null;
  error: string | null;
  updated_at: string | null;
};

const STUCK_AFTER_MS = 2 * 60 * 1000; // a processing note older than this probably died

/** Shows the note, polls every 2s while the AI works, and offers "Try again" on failure. */
export default function NoteLive({ noteId, initial }: { noteId: string; initial: NoteState }) {
  const [note, setNote] = useState<NoteState>(initial);
  const [retrying, setRetrying] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Poll while processing.
  useEffect(() => {
    if (note.status !== "processing") return;
    const supabase = createClient();
    const timer = setInterval(async () => {
      setNow(Date.now());
      const { data } = await supabase
        .from("notes")
        .select("status, content_md, topic, error, updated_at")
        .eq("id", noteId)
        .maybeSingle();
      if (data) setNote(data as NoteState);
    }, 2000);
    return () => clearInterval(timer);
  }, [note.status, noteId]);

  const generate = useCallback(async () => {
    setRetrying(true);
    setNote((n) => ({ ...n, status: "processing", error: null, updated_at: new Date().toISOString() }));
    try {
      const res = await fetch("/api/notes/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setNote((n) => ({ ...n, status: "failed", error: body.error ?? "AI failed. Try again." }));
      }
    } catch {
      setNote((n) => ({ ...n, status: "failed", error: "No internet connection. Try again." }));
    } finally {
      setRetrying(false);
    }
  }, [noteId]);

  const stuck =
    note.status === "processing" &&
    !retrying &&
    note.updated_at !== null &&
    now - Date.parse(note.updated_at) > STUCK_AFTER_MS;

  if (note.status === "processing" && !stuck) return <LoadingBoard />;

  if (note.status === "failed" || stuck || !note.content_md) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-red-50 p-5">
        <p className="font-semibold text-red-800">Couldn&apos;t make notes from these photos.</p>
        <p className="text-sm text-red-700">
          {stuck ? "This is taking too long. Something went wrong." : note.error ?? "Something went wrong."}
        </p>
        <button type="button" onClick={generate} disabled={retrying} className={primaryButton}>
          {retrying ? "Trying again…" : "Try again"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <NoteView markdown={note.content_md} />
      <button
        type="button"
        onClick={generate}
        disabled={retrying}
        className="self-start text-sm font-semibold text-indigo-600 disabled:opacity-60"
      >
        ↻ Regenerate notes
      </button>
    </div>
  );
}
