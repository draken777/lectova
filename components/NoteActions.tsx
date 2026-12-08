"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MAX_WEEK } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";
import { card, errorText, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import LanguageToggle from "@/components/LanguageToggle";
import { NOTE_LANGUAGES, type NoteLanguage } from "@/lib/language";

export type NoteMeta = {
  id: string;
  classId: string;
  weekNumber: number;
  topic: string | null;
  photoPaths: string[];
  language: NoteLanguage;
};

type Mode = "menu" | "rename" | "move" | "language" | "delete";

type Props = {
  note: NoteMeta;
  classes: ClassRow[];
  onEdit: () => void;
  onRegenerate: () => void;
  busy: boolean;
};

/** Rename topic, move to another class/week, edit text, regenerate, delete. */
export default function NoteActions({ note, classes, onEdit, onRegenerate, busy }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("menu");
  const [topic, setTopic] = useState(note.topic ?? "");
  const [classId, setClassId] = useState(note.classId);
  const [week, setWeek] = useState(note.weekNumber);
  const [language, setLanguage] = useState<NoteLanguage>(note.language);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(values: Record<string, unknown>) {
    setSaving(true);
    setError(null);
    const { error } = await createClient().from("notes").update(values).eq("id", note.id);
    setSaving(false);
    if (error) {
      setError("Couldn't save. Check your internet and try again.");
      return false;
    }
    setMode("menu");
    router.refresh();
    return true;
  }

  /** Save the new language, then make the notes again from the same photos. */
  async function changeLanguage() {
    if (language === note.language) return setMode("menu");
    if (await update({ language })) onRegenerate();
  }

  /** Opens the print dialog; "Save as PDF" there gives a clean PDF of just the note. */
  function downloadPdf() {
    const original = document.title;
    document.title = note.topic ? `${note.topic} - Lectova` : "Lectova note"; // becomes the file name
    window.addEventListener("afterprint", () => (document.title = original), { once: true });
    window.print();
  }

  async function remove() {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.from("notes").delete().eq("id", note.id);
    if (error) {
      setSaving(false);
      return setError("Couldn't delete the note. Try again.");
    }
    if (note.photoPaths.length) await supabase.storage.from("board-photos").remove(note.photoPaths);
    router.push(`/class/${note.classId}`);
    router.refresh();
  }

  const chip =
    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-black/[0.07] bg-white px-3.5 text-sm font-semibold text-ink shadow-sm transition active:scale-95 disabled:opacity-60";

  return (
    <div className="flex flex-col gap-3 print:hidden">
      {mode === "menu" && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <button type="button" className={chip} onClick={downloadPdf} disabled={busy}>
            📄 Download PDF
          </button>
          <button type="button" className={chip} onClick={onEdit} disabled={busy}>
            ✏️ Edit text
          </button>
          <button type="button" className={chip} onClick={() => setMode("rename")} disabled={busy}>
            🏷️ Rename
          </button>
          <button type="button" className={chip} onClick={() => setMode("move")} disabled={busy}>
            📁 Move
          </button>
          <button type="button" className={chip} onClick={() => setMode("language")} disabled={busy}>
            🌐 Language
          </button>
          <button type="button" className={chip} onClick={onRegenerate} disabled={busy}>
            ↻ Regenerate
          </button>
          <button
            type="button"
            className={`${chip} border-red-100 text-red-600`}
            onClick={() => setMode("delete")}
            disabled={busy}
          >
            🗑️ Delete
          </button>
        </div>
      )}

      {mode === "rename" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <label className="text-sm font-medium" htmlFor="topic">
            Topic
          </label>
          <input
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={120}
            className={inputClass}
            autoFocus
          />
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              Cancel
            </button>
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              disabled={saving}
              onClick={() => update({ topic: topic.trim() || null })}
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      )}

      {mode === "move" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <p className="text-sm font-medium">Move to</p>
          <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
            <select aria-label="Class" value={classId} onChange={(e) => setClassId(e.target.value)} className={inputClass}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
            <select aria-label="Week" value={week} onChange={(e) => setWeek(Number(e.target.value))} className={inputClass}>
              {Array.from({ length: MAX_WEEK }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Week {w}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              Cancel
            </button>
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              disabled={saving}
              onClick={() => update({ class_id: classId, week_number: week })}
            >
              {saving ? "Moving…" : "Move"}
            </button>
          </div>
        </div>
      )}

      {mode === "language" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <p className="text-sm font-medium">Write this note in</p>
          <LanguageToggle value={language} onChange={setLanguage} disabled={saving} />
          <p className="text-xs text-muted">The AI reads the photos again and rewrites the note. Your text edits will be replaced.</p>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              Cancel
            </button>
            <button type="button" className={`${primaryButton} flex-1`} disabled={saving} onClick={changeLanguage}>
              {saving ? "Saving…" : `Rewrite in ${NOTE_LANGUAGES.find((l) => l.code === language)?.label}`}
            </button>
          </div>
        </div>
      )}

      {mode === "delete" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-red-100 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Delete this note and its photos?</p>
          <p className="text-sm text-red-700">This can&apos;t be undone.</p>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-red-600 px-4 font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
              disabled={saving}
              onClick={remove}
            >
              {saving ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      )}
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
