"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MAX_WEEK } from "@/lib/autosort";
import type { ClassRow, GroupRow } from "@/lib/types";
import { errorText, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import Sheet from "@/components/Sheet";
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
  /** The group this note is posted to, if any. */
  groupId: string | null;
};

/** 20 random letters/digits: unguessable, works on http too (unlike crypto.randomUUID). */
function randomShareId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => chars[b % chars.length]).join("");
}

type Mode = "menu" | "options" | "rename" | "move" | "language" | "share" | "group" | "delete";

type Props = {
  note: NoteMeta;
  classes: ClassRow[];
  groups: GroupRow[];
  onEdit: () => void;
  onRegenerate: () => void;
  busy: boolean;
};

/** Rename topic, move to another class/week, edit text, regenerate, delete. */
export default function NoteActions({ note, classes, groups, onEdit, onRegenerate, busy }: Props) {
  const router = useRouter();
  const t = useT();
  const [mode, setMode] = useState<Mode>("menu");
  const [topic, setTopic] = useState(note.topic ?? "");
  const [classId, setClassId] = useState(note.classId);
  const [week, setWeek] = useState(note.weekNumber);
  const [language, setLanguage] = useState<NoteLanguage>(note.language);
  const [groupId, setGroupId] = useState(note.groupId ?? "");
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

  const close = () => {
    setMode("menu");
    setError(null);
  };
  const row =
    "flex w-full items-center gap-3 rounded-xl px-2 py-3.5 text-left text-[15.5px] font-semibold text-ink transition active:bg-ink/[0.04] disabled:opacity-60";
  const pick = (m: Mode) => () => {
    setError(null);
    setMode(m);
  };
  const errorLine = error && <p className={errorText}>{error}</p>;

  return (
    <>
      {/* Main actions stay under your thumb while you read. */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/90 backdrop-blur-md print:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        {/* Wide screens: a compact group on the right instead of a full-width row. */}
        <div className="mx-auto flex w-full max-w-2xl gap-2 px-4 pt-3 lg:max-w-7xl lg:justify-end lg:px-8">
          <button type="button" className={`${primaryButton} min-w-0 flex-1 px-3 whitespace-nowrap lg:w-44 lg:flex-none`} onClick={pick("share")} disabled={busy}>
            {t.note.share}
          </button>
          <button type="button" className={`${secondaryButton} w-24 shrink-0 px-2 whitespace-nowrap`} onClick={downloadPdf} disabled={busy}>
            {t.note.pdfShort}
          </button>
          <button
            type="button"
            aria-label={t.note.more}
            className={`${secondaryButton} w-14 shrink-0 px-0 text-xl`}
            onClick={pick("options")}
            disabled={busy}
          >
            ⋯
          </button>
        </div>
      </div>

      {mode === "options" && (
        <Sheet title={t.note.options} onClose={close}>
          <div className="-mx-2 -mt-2 flex flex-col divide-y divide-ink/5">
            <button type="button" className={row} onClick={() => { close(); onEdit(); }}>{t.note.edit}</button>
            <button type="button" className={row} onClick={pick("rename")}>{t.note.rename}</button>
            <button type="button" className={row} onClick={pick("group")}>{t.groups.noteMenu}</button>
            <button type="button" className={row} onClick={pick("move")}>{t.note.moveLong}</button>
            <button type="button" className={row} onClick={pick("language")}>{t.note.languageLong}</button>
            <button type="button" className={row} onClick={() => { close(); onRegenerate(); }}>{t.note.regenerateLong}</button>
            <button type="button" className={`${row} text-red-600`} onClick={pick("delete")}>{t.note.delete}</button>
          </div>
        </Sheet>
      )}

      {mode === "rename" && (
        <Sheet title={t.note.topic} onClose={close}>
          <input
            aria-label={t.note.topic}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={120}
            className={inputClass}
            autoFocus
          />
          {errorLine}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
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
        </Sheet>
      )}

      {mode === "move" && (
        <Sheet title={t.note.moveTo} onClose={close}>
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
          {errorLine}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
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
        </Sheet>
      )}

      {mode === "language" && (
        <Sheet title={t.note.rewriteIn} onClose={close}>
          <LanguageToggle value={language} onChange={setLanguage} disabled={saving} />
          <p className="text-xs text-muted">{t.note.rewriteHelp}</p>
          {errorLine}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
              {t.common.cancel}
            </button>
            <button type="button" className={`${primaryButton} flex-1`} disabled={saving} onClick={changeLanguage}>
              {saving ? t.common.saving : t.note.rewriteButton(NOTE_LANGUAGES.find((l) => l.code === language)?.label ?? "")}
            </button>
          </div>
        </Sheet>
      )}

      {mode === "share" && (
        <Sheet title={t.share.title} onClose={close}>
          <p className="-mt-2 text-sm text-muted">{t.share.help}</p>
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
              {errorLine}
              <div className="flex gap-2">
                <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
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
            <>
              {errorLine}
              <div className="flex gap-2">
                <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
                  {t.common.cancel}
                </button>
                <button type="button" className={`${primaryButton} flex-[2]`} disabled={saving} onClick={() => setSharing(true)}>
                  {saving ? t.share.creating : t.share.create}
                </button>
              </div>
            </>
          )}
        </Sheet>
      )}

      {mode === "group" && (
        <Sheet title={t.groups.noteTitle} onClose={close}>
          <p className="-mt-2 text-sm text-muted">{t.groups.noteHelp}</p>
          {groups.length === 0 ? (
            <p className="text-sm text-muted">{t.groups.noGroups}</p>
          ) : (
            <select aria-label={t.groups.shareWith} value={groupId} onChange={(e) => setGroupId(e.target.value)} className={inputClass}>
              <option value="">{t.groups.onlyMe}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  👥 {g.name}
                </option>
              ))}
            </select>
          )}
          <Link href="/groups" className="text-sm font-semibold text-accent">
            {t.groups.manage} →
          </Link>
          {errorLine}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              className={`${primaryButton} flex-1`}
              disabled={saving || groups.length === 0}
              onClick={() => update({ group_id: groupId || null })}
            >
              {saving ? t.common.saving : t.common.save}
            </button>
          </div>
        </Sheet>
      )}

      {mode === "delete" && (
        <Sheet title={t.note.deleteTitle} onClose={close}>
          <p className="-mt-2 text-sm text-muted">{t.note.deleteText}</p>
          {errorLine}
          <div className="flex gap-2">
            <button type="button" className={`${secondaryButton} flex-1`} onClick={close}>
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
        </Sheet>
      )}

      {mode === "menu" && error && <p className={`${errorText} print:hidden`}>{error}</p>}
    </>
  );
}
