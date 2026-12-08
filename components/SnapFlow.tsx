"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { autosort, type AutosortSlot } from "@/lib/autosort";
import { GENERAL_CLASS, type ClassRow } from "@/lib/types";
import PhotoPicker, { type PickedPhoto } from "@/components/PhotoPicker";
import ClassWeekPicker from "@/components/ClassWeekPicker";
import { errorText, label, primaryButton } from "@/components/ui";
import LanguageToggle from "@/components/LanguageToggle";
import type { NoteLanguage } from "@/lib/language";

type Props = {
  classes: ClassRow[];
  slots: AutosortSlot[];
  semesterStart: string;
  timezone: string;
  /** Set when the user started from inside a class page: always file into that class. */
  presetClassId?: string;
  /** The language the student picked last time. */
  defaultLanguage: NoteLanguage;
};

/** Snap flow: photos → detected class + week (editable) → upload → note page. */
export default function SnapFlow({ classes, slots, semesterStart, timezone, presetClassId, defaultLanguage }: Props) {
  const router = useRouter();
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [manual, setManual] = useState<{ classId: string; weekNumber: number } | null>(null);
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState<NoteLanguage>(defaultLanguage);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Auto-sort from the earliest photo time (or now), until the user changes the dropdowns.
  const detected = useMemo(() => {
    const takenAt = photos.length ? new Date(Math.min(...photos.map((p) => p.takenAt))) : new Date();
    return autosort({ takenAt, slots, semesterStart, timezone });
  }, [photos, slots, semesterStart, timezone]);

  const generalId = classes.find((c) => c.name === GENERAL_CLASS.name)?.id;
  const classId = manual?.classId ?? presetClassId ?? detected.classId ?? generalId ?? "";
  const weekNumber = manual?.weekNumber ?? detected.weekNumber;

  let hint =
    classes.length === 0
      ? "Saved under General. Add your classes in Settings any time."
      : "Pick the class, or leave it in General.";
  if (manual) hint = "";
  else if (presetClassId) hint = "Week detected from the date. You can change it.";
  else if (detected.classId && detected.confidence === "high") hint = "Detected from your schedule. Tap to change.";
  else if (detected.classId) hint = "Best guess from your schedule. Please check.";

  const takenAtIso = () =>
    new Date(photos.length ? Math.min(...photos.map((p) => p.takenAt)) : Date.now()).toISOString();

  async function makeNotes() {
    if (photos.length === 0) return setError("Add at least one photo.");
    setError(null);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setError("You're logged out. Please log in again.");
    const uid = auth.user.id;

    // No class picked: file it under "General" (create that class the first time).
    let targetClassId = classId;
    if (!targetClassId) {
      targetClassId = classes.find((c) => c.name === GENERAL_CLASS.name)?.id ?? "";
      if (!targetClassId) {
        const { data: general, error: classError } = await supabase
          .from("classes")
          .insert({ user_id: uid, ...GENERAL_CLASS })
          .select("id")
          .single();
        if (classError || !general) return setError("Couldn't create the note. Check your internet and try again.");
        targetClassId = general.id;
      }
    }

    setStatus("Creating note…");
    const { data: note, error: noteError } = await supabase
      .from("notes")
      .insert({
        user_id: uid,
        class_id: targetClassId,
        week_number: weekNumber,
        topic: topic.trim() || null,
        status: "processing",
        language,
        taken_at: takenAtIso(),
      })
      .select("id")
      .single();
    if (noteError || !note) {
      setStatus(null);
      return setError("Couldn't create the note. Check your internet and try again.");
    }

    const paths: string[] = [];
    try {
      for (let i = 0; i < photos.length; i++) {
        setStatus(`Uploading photo ${i + 1} of ${photos.length}…`);
        const path = `${uid}/${note.id}/${i}.jpg`;
        const { error: upErr } = await supabase.storage
          .from("board-photos")
          .upload(path, photos[i].blob, { contentType: "image/jpeg", upsert: true });
        if (upErr) throw upErr;
        paths.push(path);
      }
      const { error: rowsErr } = await supabase.from("note_photos").insert(
        paths.map((storage_path, position) => ({ note_id: note.id, user_id: uid, storage_path, position })),
      );
      if (rowsErr) throw rowsErr;
    } catch {
      // Clean up so a half-finished note doesn't show up in the library.
      if (paths.length) await supabase.storage.from("board-photos").remove(paths);
      await supabase.from("notes").delete().eq("id", note.id);
      setStatus(null);
      return setError("Upload failed. Check your internet and try again.");
    }

    // Remember the language for next time (not important if it fails).
    if (language !== defaultLanguage) {
      supabase.from("profiles").update({ note_language: language }).eq("id", uid).then(() => {});
    }

    // Start the AI in the background; the note page shows progress.
    fetch("/api/notes/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ noteId: note.id }),
    }).catch(() => {});

    setStatus("Done! Opening your note…");
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    router.push(`/note/${note.id}`);
  }

  const busy = status !== null;

  return (
    <div className="flex flex-col gap-4">
      <PhotoPicker photos={photos} onChange={setPhotos} />
      {photos.length > 0 && (
        <>
          <ClassWeekPicker
            classes={classes}
            classId={classId}
            weekNumber={weekNumber}
            topic={topic}
            hint={hint}
            onChange={(v) => {
              setManual({ classId: v.classId, weekNumber: v.weekNumber });
              setTopic(v.topic);
            }}
          />
          <div className="flex flex-col gap-2">
            <span className={label}>Write the notes in</span>
            <LanguageToggle value={language} onChange={setLanguage} disabled={busy} />
          </div>
          {error && <p className={errorText}>{error}</p>}
          <button type="button" onClick={makeNotes} disabled={busy} className={`${primaryButton} h-14 text-lg shadow-float`}>
            {status ?? "✨ Make notes"}
          </button>
        </>
      )}
      {photos.length === 0 && error && <p className={errorText}>{error}</p>}
    </div>
  );
}
