"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MAX_WEEK } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";
import { card, errorText, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import LanguageToggle from "@/components/LanguageToggle";
import { NOTE_LANGUAGES, type NoteLanguage } from "@/lib/language";
import { useT } from "@/components/I18nProvider";

export type NoteMeta = {
  id: string;
  classId: string;
  weekNumber: number;
  topic: string | null;
  photoPaths: string[];
  language: NoteLanguage;
  shareId: string | null;
};

/** 20 random letters/digits: unguessable, works on http too (unlike crypto.randomUUID). */
function randomShareId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => chars[b % chars.length]).join("");
}

type Mode = "menu" | "rename" | "move" | "language" | "share" | "delete";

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
  const t = useT();
  const [mode, setMode] = useState<Mode>("menu");
  const [topic, setTopic] = useState(note.topic ?? "");
  const [classId, setClassId] = useState(note.classId);
  const [week, setWeek] = useState(note.weekNumber);
  const [language, setLanguage] = useState<NoteLanguage>(note.language);
  const [shareId, setShareId] = useState<string | null>(note.shareId);
  const [copied, setCopied] = useState(false);
  const shareUrl = shareId && typeof window !== "undefined" ? `${window.location.origin}/s/${shareId}` : "";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(values: Record<string, unknown>) {
    setSaving(true);
    setError(null);
    const { error } = await createClient().from("notes").update(values).eq("id", note.id);
    setSaving(false);
    if (error) {
      setError(t.note.updateError);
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
    document.title = note.topic ? `${note.topic} - Lectova` : t.note.pdfName; // becomes the file name
    window.addEventListener("afterprint", () => (document.title = original), { once: true });
    window.print();
  }

  /** Turn the public link on (new random id) or off (null). */
  async function setSharing(on: boolean) {
    setSaving(true);
    setError(null);
    const next = on ? randomShareId() : null;
    const { error } = await createClient().from("notes").update({ share_id: next }).eq("id", note.id);
    setSaving(false);
    if (error) return setError(t.share.error);
    setShareId(next);
    setCopied(false);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      window.prompt(t.share.copy, shareUrl); // old browsers / http: let them copy by hand
    }
  }

  async function nativeShare() {
    await navigator.share({ title: note.topic ?? "Lectova", text: t.share.shareText(note.topic ?? "Lectova"), url: shareUrl }).catch(() => {});
  }

  async function remove() {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.from("notes").delete().eq("id", note.id);
    if (error) {
      setSaving(false);
      return setError(t.note.deleteError);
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
          <button type="button" className={chip} onClick={() => setMode("share")} disabled={busy}>
            {t.note.share}
          </button>
          <button type="button" className={chip} onClick={downloadPdf} disabled={busy}>
            {t.note.pdf}
          </button>
          <button type="button" className={chip} onClick={onEdit} disabled={busy}>
            {t.note.edit}
          </button>
          <button type="button" className={chip} onClick={() => setMode("rename")} disabled={busy}>
            {t.note.rename}
          </button>
          <button type="button" className={chip} onClick={() => setMode("move")} disabled={busy}>
            {t.note.move}
          </button>
          <button type="button" className={chip} onClick={() => setMode("language")} disabled={busy}>
            {t.note.language}
          </button>
          <button type="button" className={chip} onClick={onRegenerate} disabled={busy}>
            {t.note.regenerate}
          </button>
          <button
            type="button"
            className={`${chip} border-red-100 text-red-600`}
            onClick={() => setMode("delete")}
            disabled={busy}
          >
            {t.note.delete}
          </button>
        </div>
      )}

      {mode === "rename" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <label className="text-sm font-medium" htmlFor="topic">
            {t.note.topic}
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
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              disabled={saving}
              onClick={() => update({ topic: topic.trim() || null })}
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </div>
        </div>
      )}

      {mode === "move" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <p className="text-sm font-medium">{t.note.moveTo}</p>
          <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
            <select aria-label={t.note.class} value={classId} onChange={(e) => setClassId(e.target.value)} className={inputClass}>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
            <select aria-label={t.note.weekLabel} value={week} onChange={(e) => setWeek(Number(e.target.value))} className={inputClass}>
              {Array.from({ length: MAX_WEEK }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  {t.common.week(w)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              disabled={saving}
              onClick={() => update({ class_id: classId, week_number: week })}
            >
              {saving ? t.note.moving : t.note.moveButton}
            </button>
          </div>
        </div>
      )}

      {mode === "language" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <p className="text-sm font-medium">{t.note.rewriteIn}</p>
          <LanguageToggle value={language} onChange={setLanguage} disabled={saving} />
          <p className="text-xs text-muted">{t.note.rewriteHelp}</p>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              {t.common.cancel}
            </button>
            <button type="button" className={`${primaryButton} flex-1`} disabled={saving} onClick={changeLanguage}>
              {saving ? t.common.saving : t.note.rewriteButton(NOTE_LANGUAGES.find((l) => l.code === language)?.label ?? "")}
            </button>
          </div>
        </div>
      )}

      {mode === "share" && (
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <p className="font-semibold">{t.share.title}</p>
          <p className="text-xs text-muted">{t.share.help}</p>
          {shareId ? (
            <>
              <input readOnly value={shareUrl} onFocus={(e) => e.target.select()} className={`${inputClass} text-sm`} />
              <div className="flex gap-2">
                <button type="button" className={`${primaryButton} flex-1`} onClick={copyLink}>
                  {copied ? t.share.copied : t.share.copy}
                </button>
                {typeof navigator !== "undefined" && "share" in navigator && (
                  <button type="button" className={`${secondaryButton} flex-1`} onClick={nativeShare}>
                    {t.share.shareVia}
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
                  {t.common.done}
                </button>
                <button
                  type="button"
                  className="h-12 flex-1 rounded-xl text-sm font-semibold text-red-600 active:bg-red-50 disabled:opacity-60"
                  disabled={saving}
                  onClick={() => setSharing(false)}
                >
                  {saving ? t.share.stopping : t.share.stop}
                </button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
                {t.common.cancel}
              </button>
              <button type="button" className={`${primaryButton} flex-[2]`} disabled={saving} onClick={() => setSharing(true)}>
                {saving ? t.share.creating : t.share.create}
              </button>
            </div>
          )}
        </div>
      )}

      {mode === "delete" && (
        <div className="flex flex-col gap-2 rounded-2xl border border-red-100 bg-red-50 p-4">
          <p className="font-semibold text-red-800">{t.note.deleteTitle}</p>
          <p className="text-sm text-red-700">{t.note.deleteText}</p>
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={() => setMode("menu")}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-red-600 px-4 font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
              disabled={saving}
              onClick={remove}
            >
              {saving ? t.note.deleting : t.common.delete}
            </button>
          </div>
        </div>
      )}
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
