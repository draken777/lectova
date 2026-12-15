"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import LoadingBoard from "@/components/LoadingBoard";
import NoteActions, { type NoteMeta } from "@/components/NoteActions";
import type { ClassRow, GroupRow } from "@/lib/types";
import { useT } from "@/components/I18nProvider";
import { errorText, primaryButton, secondaryButton } from "@/components/ui";

export type NoteState = {
  status: "processing" | "ready" | "failed";
  content_md: string | null;
  topic: string | null;
  error: string | null;
  updated_at: string | null;
};

// The markdown/formula renderer is big, so the browser only downloads it when the note
// changes here (just generated, rewritten or edited). Otherwise the server's HTML is shown.
const NoteView = dynamic(() => import("@/components/NoteView"), {
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-ink/[0.06]" />,
});

const STUCK_AFTER_MS = 2 * 60 * 1000; // a processing note older than this probably died

/** Shows the note, polls every 2s while the AI works, and offers "Try again" on failure. */
type Props = {
  noteId: string;
  initial: NoteState;
  meta: NoteMeta;
  classes: ClassRow[];
  /** Groups you're in, for "Share with a group". */
  groups: GroupRow[];
  /** initial.content_md already rendered on the server. */
  rendered?: ReactNode;
};

export default function NoteLive({ noteId, initial, meta, classes, groups, rendered }: Props) {
  const t = useT();
  const [note, setNote] = useState<NoteState>(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // True once we've watched this note finish processing on this page: play the block-by-block reveal.
  const [justFinished, setJustFinished] = useState(false);
  const [prevStatus, setPrevStatus] = useState(note.status);
  if (note.status !== prevStatus) {
    setPrevStatus(note.status);
    if (prevStatus === "processing" && note.status === "ready") setJustFinished(true);
  }

  // Poll while processing, e.g. a note that was just snapped and is still being written.
  // Not while our own "rewrite"/"try again" request is running: the database still holds the
  // old finished note for a moment, and the poll would show that old version and stop.
  useEffect(() => {
    if (note.status !== "processing" || retrying) return;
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
  }, [note.status, noteId, retrying]);

  const generate = useCallback(async () => {
    setRetrying(true);
    setNotice(null);
    const before = note;
    setNote((n) => ({ ...n, status: "processing", error: null, updated_at: new Date().toISOString() }));
    try {
      const res = await fetch("/api/notes/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      if (res.ok) {
        // The request finishes only after the new notes are saved, so load them now.
        const { data } = await createClient()
          .from("notes")
          .select("status, content_md, topic, error, updated_at")
          .eq("id", noteId)
          .maybeSingle();
        if (data) setNote(data as NoteState);
      } else {
        const body = (await res.json().catch(() => ({}))) as { error?: string; limit?: boolean };
        if (body.limit && before.content_md) {
          // Daily limit on a finished note: keep showing it, explain why nothing changed.
          setNote(before);
          setNotice(body.error ?? null);
        } else {
          setNote((n) => ({ ...n, status: "failed", error: body.error ?? t.note.aiFailed }));
        }
      }
    } catch {
      setNote((n) => ({ ...n, status: "failed", error: t.common.noInternet }));
    } finally {
      setRetrying(false);
    }
  }, [noteId, t, note]);

  const stuck =
    note.status === "processing" &&
    !retrying &&
    note.updated_at !== null &&
    now - Date.parse(note.updated_at) > STUCK_AFTER_MS;

  if (note.status === "processing" && !stuck) return <LoadingBoard />;

  if (note.status === "failed" || stuck || !note.content_md) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 p-5">
        <p className="font-semibold text-red-800">{t.note.failedTitle}</p>
        <p className="text-sm text-red-700">
          {stuck ? t.note.stuck : note.error ?? t.note.somethingWrong}
        </p>
        <button type="button" onClick={generate} disabled={retrying} className={primaryButton}>
          {retrying ? t.note.tryingAgain : t.note.tryAgain}
        </button>
      </div>
    );
  }

  async function saveEdit() {
    setSaving(true);
    setSaveError(null);
    const { error } = await createClient().from("notes").update({ content_md: draft }).eq("id", noteId);
    setSaving(false);
    if (error) return setSaveError(t.note.saveError);
    setNote((n) => ({ ...n, content_md: draft }));
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs text-muted">
          {t.note.editHelp}
        </p>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-h-[60vh] w-full rounded-2xl border border-ink/10 bg-surface p-4 font-mono text-sm leading-relaxed shadow-card outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
        />
        {saveError && <p className={errorText}>{saveError}</p>}
        <div className="sticky bottom-3 flex gap-2">
          <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setEditing(false)}>
            {t.common.cancel}
          </button>
          <button type="button" className={`${primaryButton} flex-1`} onClick={saveEdit} disabled={saving}>
            {saving ? t.common.saving : t.common.save}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {notice && <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{notice}</p>}
      <NoteActions
        note={meta}
        classes={classes}
        groups={groups}
        busy={retrying}
        onEdit={() => {
          setDraft(note.content_md ?? "");
          setEditing(true);
        }}
        onRegenerate={generate}
      />
      {rendered && !justFinished && note.content_md === initial.content_md ? (
        rendered
      ) : (
        <NoteView markdown={note.content_md} hideTitle reveal={justFinished} />
      )}
    </div>
  );
}
