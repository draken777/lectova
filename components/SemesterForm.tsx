"use client";

import { useEffect, useState } from "react";
import { createClient, currentUserId } from "@/lib/supabase/client";
import { errorText, inputClass, primaryButton } from "@/components/ui";
import { useT } from "@/components/I18nProvider";

type Props = {
  /** Called after a successful save (onboarding moves to the next step). */
  onSaved?: () => void;
  saveLabel?: string;
  /** Semester start the server already loaded (Settings): skips the load in the browser. */
  initialDate?: string | null;
};

/** Semester start date. Also saves the phone's timezone, used by auto-sort. */
export default function SemesterForm({ onSaved, saveLabel, initialDate }: Props) {
  const t = useT();
  const preloaded = initialDate !== undefined;
  const [date, setDate] = useState(initialDate ?? "");
  const [loading, setLoading] = useState(!preloaded);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (preloaded) return;
    async function load() {
      const supabase = createClient();
      const { data, error } = await supabase.from("profiles").select("semester_start").maybeSingle();
      if (error) setError(t.semester.loadError);
      setDate(data?.semester_start ?? "");
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date) return setError(t.semester.pick);
    setSaving(true);
    setError(null);
    setSaved(false);
    const supabase = createClient();
    const userId = await currentUserId(supabase);
    if (!userId) {
      setSaving(false);
      return setError(t.common.loggedOut);
    }
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Baku";
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: userId, semester_start: date, timezone });
    setSaving(false);
    if (error) return setError(t.semester.saveError);
    setSaved(true);
    onSaved?.();
  }

  if (loading) return <p className="text-muted/70">{t.common.loading}</p>;

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {t.semester.label}
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputClass}
          required
        />
      </label>
      <p className="text-xs text-muted">{t.semester.help}</p>
      {error && <p className={errorText}>{error}</p>}
      {saved && !onSaved && <p className="text-sm text-green-700">{t.common.saved}</p>}
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? t.common.saving : saveLabel ?? t.common.save}
      </button>
    </form>
  );
}
