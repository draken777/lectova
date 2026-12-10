"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient, currentUserId } from "@/lib/supabase/client";
import { autosort, type AutosortSlot } from "@/lib/autosort";
import { GENERAL_CLASS, isGeneralClass, type ClassRow } from "@/lib/types";
import { useT } from "@/components/I18nProvider";
import PhotoPicker, { type PickedPhoto } from "@/components/PhotoPicker";
import ClassWeekPicker from "@/components/ClassWeekPicker";
import { errorText, primaryButton } from "@/components/ui";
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
  const t = useT();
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

  const generalId = classes.find(isGeneralClass)?.id;
  const classId = manual?.classId ?? presetClassId ?? detected.classId ?? generalId ?? "";
  const weekNumber = manual?.weekNumber ?? detected.weekNumber;

  let hint = classes.length === 0 ? t.snap.hintNoClasses : t.snap.hintPick;
  if (manual) hint = "";
  else if (presetClassId) hint = t.snap.hintPreset;
  else if (detected.classId && detected.confidence === "high") hint = t.snap.hintHigh;
  else if (detected.classId) hint = t.snap.hintGuess;

  const takenAtIso = () =>
    new Date(photos.length ? Math.min(...photos.map((p) => p.takenAt)) : Date.now()).toISOString();

  async function makeNotes() {
    if (photos.length === 0) return setError(t.snap.addPhoto);
    setError(null);
    const supabase = createClient();
    const userId = await currentUserId(supabase);
    if (!userId) return setError(t.common.loggedOut);
    const uid = userId;

    // No class picked: file it under "General" (create that class the first time).
    let targetClassId = classId;
    if (!targetClassId) {
      targetClassId = generalId ?? "";
      if (!targetClassId) {
        const { data: general, error: classError } = await supabase
          .from("classes")
          .insert({ user_id: uid, ...GENERAL_CLASS, name: t.common.general })
          .select("id")
          .single();
        if (classError || !general) return setError(t.snap.createError);
        targetClassId = general.id;
      }
    }

    setStatus(t.snap.creating);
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
      return setError(t.snap.createError);
    }

    const paths = photos.map((_, i) => `${uid}/${note.id}/${i}.jpg`);
    try {
      // All photos upload at the same time (was one after another).
      let done = 0;
      setStatus(t.snap.uploading(1, photos.length));
      const results = await Promise.all(
        photos.map(async (p, i) => {
          const res = await supabase.storage
            .from("board-photos")
            .upload(paths[i], p.blob, { contentType: "image/jpeg", upsert: true });
          done++;
          setStatus(t.snap.uploading(Math.min(done + 1, photos.length), photos.length));
          return res;
        }),
      );
      if (results.some((r) => r.error)) throw new Error("upload failed");
      const { error: rowsErr } = await supabase.from("note_photos").insert(
        paths.map((storage_path, position) => ({ note_id: note.id, user_id: uid, storage_path, position })),
      );
      if (rowsErr) throw rowsErr;
    } catch {
      // Clean up so a half-finished note doesn't show up in the library.
      if (paths.length) await supabase.storage.from("board-photos").remove(paths);
      await supabase.from("notes").delete().eq("id", note.id);
      setStatus(null);
      return setError(t.snap.uploadError);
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

    setStatus(t.snap.opening);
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
            language={language}
            disabled={busy}
            onChange={(v) => {
              setManual({ classId: v.classId, weekNumber: v.weekNumber });
              setTopic(v.topic);
            }}
            onLanguage={setLanguage}
          />
          {hint && <p className="-mt-1 px-1 text-center text-xs text-muted">{hint}</p>}
          <Link href="/settings" className="-mt-2 text-center text-xs text-muted/70 underline-offset-2 active:underline">
            {t.snap.wrongClass}
          </Link>
          {error && <p className={errorText}>{error}</p>}
          {/* Always one thumb-tap away. */}
          <div
            className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/90 backdrop-blur-md"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            <div className="mx-auto w-full max-w-md px-4 pt-3 lg:max-w-xl">
              <button type="button" onClick={makeNotes} disabled={busy} className={`${primaryButton} h-14 w-full text-lg shadow-float`}>
                {status ?? t.snap.make}
              </button>
            </div>
          </div>
          <div className="h-20" aria-hidden />
        </>
      )}
      {photos.length === 0 && error && <p className={errorText}>{error}</p>}
    </div>
  );
}
