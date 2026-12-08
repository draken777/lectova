"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CLASS_COLORS, CLASS_EMOJIS, type ClassRow } from "@/lib/types";
import { errorText, inputClass, secondaryButton } from "@/components/ui";
import { useT } from "@/components/I18nProvider";

type Props = {
  /** Tells the parent how many classes exist (onboarding needs at least one). */
  onChange?: (classes: ClassRow[]) => void;
};

/** Add and remove classes: name, emoji, color. */
export default function ClassesEditor({ onChange }: Props) {
  const t = useT();
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState<string>(CLASS_EMOJIS[0]);
  const [color, setColor] = useState<string>(CLASS_COLORS[0]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function update(next: ClassRow[]) {
    setClasses(next);
    onChange?.(next);
  }

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("classes")
        .select("id, name, color, emoji")
        .order("created_at");
      if (error) setError(t.classes.loadError);
      const rows = (data ?? []) as ClassRow[];
      setClasses(rows);
      onChange?.(rows);
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function addClass(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError(t.classes.typeName);
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setBusy(false);
      return setError(t.common.loggedOut);
    }
    const { data, error } = await supabase
      .from("classes")
      .insert({ user_id: auth.user.id, name: trimmed, emoji, color })
      .select("id, name, color, emoji")
      .single();
    setBusy(false);
    if (error || !data) return setError(t.classes.addError);
    update([...classes, data as ClassRow]);
    setName("");
    // pick the next color so classes look different by default
    setColor(CLASS_COLORS[(classes.length + 1) % CLASS_COLORS.length]);
  }

  async function removeClass(id: string) {
    if (confirmDelete !== id) return setConfirmDelete(id);
    setConfirmDelete(null);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.from("classes").delete().eq("id", id);
    if (error) return setError(t.classes.deleteError);
    update(classes.filter((c) => c.id !== id));
  }

  if (loading) return <p className="text-muted/70">{t.common.loading}</p>;

  return (
    <div className="flex flex-col gap-4">
      {classes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {classes.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-3 shadow-card"
            >
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
                style={{ backgroundColor: c.color }}
              >
                {c.emoji}
              </span>
              <span className="flex-1 font-semibold">{c.name}</span>
              <button
                type="button"
                onClick={() => removeClass(c.id)}
                className="rounded-full px-3 py-1.5 text-sm font-semibold text-red-600 active:bg-red-50"
              >
                {confirmDelete === c.id ? t.classes.tapAgain : t.common.delete}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={addClass} className="flex flex-col gap-3 rounded-2xl border border-dashed border-black/15 bg-white/60 p-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.classes.placeholder}
          maxLength={40}
          className={inputClass}
        />
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.classes.emoji}>
          {CLASS_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setEmoji(em)}
              aria-pressed={emoji === em}
              className={`h-10 w-10 rounded-lg text-xl ${emoji === em ? "bg-brand-100 ring-2 ring-brand-500" : "bg-paper"}`}
            >
              {em}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.classes.color}>
          {CLASS_COLORS.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setColor(col)}
              aria-label={`${t.classes.color} ${col}`}
              aria-pressed={color === col}
              className={`h-8 w-8 rounded-full ${color === col ? "ring-2 ring-ink ring-offset-2" : ""}`}
              style={{ backgroundColor: col }}
            />
          ))}
        </div>
        <button type="submit" disabled={busy} className={secondaryButton}>
          {busy ? t.common.adding : t.classes.add}
        </button>
      </form>
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
