"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLASS_COLORS, CLASS_EMOJIS } from "@/lib/types";
import { errorText, primaryButton, secondaryButton } from "@/components/ui";
import ClassFields, { type ClassDraft } from "@/components/ClassFields";
import Sheet from "@/components/Sheet";
import { useT } from "@/components/I18nProvider";

/** Dashed "+ Add class" tile on the home grid. Opens a sheet with name, emoji and color. */
export default function AddClassCard({ classCount, wide }: { classCount: number; wide?: boolean }) {
  const t = useT();
  const router = useRouter();
  const fresh = (): ClassDraft => ({
    name: "",
    emoji: CLASS_EMOJIS[classCount % CLASS_EMOJIS.length],
    color: CLASS_COLORS[classCount % CLASS_COLORS.length], // new classes look different by default
  });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ClassDraft>(fresh);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openSheet() {
    setDraft(fresh());
    setError(null);
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return setError(t.classes.typeName);
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setBusy(false);
      return setError(t.common.loggedOut);
    }
    const { error } = await supabase
      .from("classes")
      .insert({ user_id: auth.user.id, name, emoji: draft.emoji, color: draft.color });
    setBusy(false);
    if (error) return setError(t.classes.addError);
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        className={`flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-brand-200 bg-white/60 font-semibold text-brand-600 transition active:scale-[0.97] ${wide ? "h-14 flex-row" : "h-36"}`}
      >
        <span className={`flex items-center justify-center rounded-xl bg-brand-50 text-2xl leading-none ${wide ? "h-8 w-8 text-xl" : "h-11 w-11"}`}>+</span>
        {t.classes.addShort}
      </button>
      {open && (
        <Sheet title={t.classes.newClass} onClose={() => setOpen(false)}>
          <form onSubmit={save} className="flex flex-col gap-3">
            <ClassFields value={draft} onChange={setDraft} autoFocus />
            {error && <p className={errorText}>{error}</p>}
            <div className="mt-1 flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className={`${secondaryButton} flex-1`}>
                {t.common.cancel}
              </button>
              <button type="submit" disabled={busy} className={`${primaryButton} flex-[2]`}>
                {busy ? t.common.adding : t.classes.addShort}
              </button>
            </div>
          </form>
        </Sheet>
      )}
    </>
  );
}
