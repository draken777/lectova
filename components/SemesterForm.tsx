"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { errorText, inputClass, primaryButton } from "@/components/ui";

type Props = {
  /** Called after a successful save (onboarding moves to the next step). */
  onSaved?: () => void;
  saveLabel?: string;
};

/** Semester start date. Also saves the phone's timezone, used by auto-sort. */
export default function SemesterForm({ onSaved, saveLabel = "Save" }: Props) {
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase.from("profiles").select("semester_start").maybeSingle();
      if (error) setError("Couldn't load your semester. Pull down to refresh.");
      setDate(data?.semester_start ?? "");
      setLoading(false);
    }
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return setError("Pick the date your semester started.");
    setSaving(true);
    setError(null);
    setSaved(false);
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setSaving(false);
      return setError("You're logged out. Please log in again.");
    }
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Baku";
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: auth.user.id, semester_start: date, timezone });
    setSaving(false);
    if (error) return setError("Couldn't save. Check your internet and try again.");
    setSaved(true);
    onSaved?.();
  }

  if (loading) return <p className="text-gray-400">Loading…</p>;

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        First day of the semester (week 1)
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
          required
        />
      </label>
      <p className="text-xs text-gray-500">We use this to file each note under the right week.</p>
      {error && <p className={errorText}>{error}</p>}
      {saved && !onSaved && <p className="text-sm text-green-700">Saved ✓</p>}
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? "Saving…" : saveLabel}
      </button>
    </form>
  );
}
