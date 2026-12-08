"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ClassRow } from "@/lib/types";
import { errorText, primaryButton, secondaryButton } from "@/components/ui";
import ClassFields, { type ClassDraft } from "@/components/ClassFields";
import Sheet from "@/components/Sheet";
import { useT } from "@/components/I18nProvider";

type Mode = "closed" | "menu" | "edit" | "delete";

/** ⋯ button on a class page: edit name/emoji/color, or delete the class (and its notes). */
export default function ClassMenu({ cls, noteCount }: { cls: ClassRow; noteCount: number }) {
  const t = useT();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("closed");
  const [draft, setDraft] = useState<ClassDraft>({ name: cls.name, emoji: cls.emoji, color: cls.color });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function go(next: Mode) {
    setError(null);
    if (next === "edit") setDraft({ name: cls.name, emoji: cls.emoji, color: cls.color });
    setMode(next);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return setError(t.classes.typeName);
    setBusy(true);
    setError(null);
    const { error } = await createClient()
      .from("classes")
      .update({ name, emoji: draft.emoji, color: draft.color })
      .eq("id", cls.id);
    setBusy(false);
    if (error) return setError(t.classes.updateError);
    setMode("closed");
    router.refresh();
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    // Collect photo paths first: deleting the class removes its notes, but not the files in storage.
    const { data: photos } = await supabase
      .from("note_photos")
      .select("storage_path, notes!inner(class_id)")
      .eq("notes.class_id", cls.id);
    const { error } = await supabase.from("classes").delete().eq("id", cls.id);
    if (error) {
      setBusy(false);
      return setError(t.classes.deleteError);
    }
    const paths = (photos ?? []).map((p) => p.storage_path as string);
    if (paths.length) await supabase.storage.from("board-photos").remove(paths);
    router.push("/library");
    router.refresh();
  }

  const row =
    "flex h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-[16px] font-semibold transition active:bg-black/[0.04]";

  return (
    <>
      <button
        type="button"
        onClick={() => go("menu")}
        aria-label={t.classes.options}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted active:bg-black/5"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      {mode === "menu" && (
        <Sheet title={`${cls.emoji} ${cls.name}`} onClose={() => setMode("closed")}>
          <div className="-mx-2 flex flex-col">
            <button type="button" className={`${row} text-ink`} onClick={() => go("edit")}>
              <span aria-hidden>✏️</span>
              {t.classes.edit}
            </button>
            <button type="button" className={`${row} text-red-600`} onClick={() => go("delete")}>
              <span aria-hidden>🗑️</span>
              {t.classes.deleteClass}
            </button>
          </div>
          <button type="button" onClick={() => setMode("closed")} className={secondaryButton}>
            {t.common.cancel}
          </button>
        </Sheet>
      )}

      {mode === "edit" && (
        <Sheet title={t.classes.editClass} onClose={() => setMode("closed")}>
          <form onSubmit={save} className="flex flex-col gap-3">
            <ClassFields value={draft} onChange={setDraft} autoFocus />
            {error && <p className={errorText}>{error}</p>}
            <div className="mt-1 flex gap-2">
              <button type="button" onClick={() => setMode("closed")} className={`${secondaryButton} flex-1`}>
                {t.common.cancel}
              </button>
              <button type="submit" disabled={busy} className={`${primaryButton} flex-[2]`}>
                {busy ? t.common.saving : t.common.save}
              </button>
            </div>
          </form>
        </Sheet>
      )}

      {mode === "delete" && (
        <Sheet title={t.classes.deleteTitle(cls.name)} onClose={() => !busy && setMode("closed")}>
          <p className="text-[15px] text-muted">{t.classes.deleteText(noteCount)}</p>
          {error && <p className={errorText}>{error}</p>}
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => setMode("closed")} className={`${secondaryButton} flex-1`}>
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={remove}
              className="inline-flex h-12 flex-[2] items-center justify-center rounded-xl bg-red-600 px-5 font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? t.classes.deleting : t.common.delete}
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
