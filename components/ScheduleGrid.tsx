"use client";

import { useEffect, useState } from "react";
import { createClient, currentUserId } from "@/lib/supabase/client";
import type { ClassRow, SlotRow } from "@/lib/types";
import { errorText, inputClass } from "@/components/ui";
import TimeSelect from "@/components/TimeSelect";
import { useT } from "@/components/I18nProvider";

const hhmm = (t: string) => t.slice(0, 5);

/** Lectures at our university last 1h15m, so the end time defaults to start + 75 min. */
export const DEFAULT_LECTURE_MINUTES = 75;

export function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 55);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Weekly time slots for each class, e.g. PP1 · Mon 10:00–11:50.
 * initial: data the server already loaded (Settings), so there's no second wait in the browser.
 */
export default function ScheduleGrid({ initial }: { initial?: { classes: ClassRow[]; slots: SlotRow[] } }) {
  const t = useT();
  const [classes, setClasses] = useState<ClassRow[]>(initial?.classes ?? []);
  const [slots, setSlots] = useState<SlotRow[]>(initial?.slots ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) return;
    async function load() {
      const supabase = createClient();
      const [c, s] = await Promise.all([
        supabase.from("classes").select("id, name, color, emoji").order("created_at"),
        supabase
          .from("class_slots")
          .select("id, class_id, weekday, start_time, end_time")
          .order("weekday")
          .order("start_time"),
      ]);
      if (c.error || s.error) setError(t.schedule.loadError);
      setClasses((c.data ?? []) as ClassRow[]);
      setSlots((s.data ?? []) as SlotRow[]);
      setLoading(false);
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function addSlot(classId: string, weekday: number, start: string, end: string) {
    setError(null);
    if (!start || !end || end <= start) {
      setError(t.schedule.endAfterStart);
      return false;
    }
    const supabase = createClient();
    const userId = await currentUserId(supabase);
    if (!userId) {
      setError(t.common.loggedOut);
      return false;
    }
    const { data, error } = await supabase
      .from("class_slots")
      .insert({ class_id: classId, user_id: userId, weekday, start_time: start, end_time: end })
      .select("id, class_id, weekday, start_time, end_time")
      .single();
    if (error || !data) {
      setError(t.schedule.saveError);
      return false;
    }
    setSlots((prev) =>
      [...prev, data as SlotRow].sort(
        (a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
      ),
    );
    return true;
  }

  async function removeSlot(id: string) {
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.from("class_slots").delete().eq("id", id);
    if (error) return setError(t.schedule.removeError);
    setSlots((prev) => prev.filter((s) => s.id !== id));
  }

  if (loading) return <p className="text-muted/70">{t.common.loading}</p>;
  if (classes.length === 0) return <p className="text-muted">{t.schedule.addClassFirst}</p>;

  return (
    <div className="flex flex-col gap-4">
      {error && <p className={errorText}>{error}</p>}
      {classes.map((c) => (
        <section
          key={c.id}
          className="flex flex-col gap-2 rounded-2xl border border-ink/5 bg-surface p-4 shadow-card"
          style={{ borderLeft: `6px solid ${c.color}` }}
        >
          <h3 className="font-semibold">
            {c.emoji} {c.name}
          </h3>
          {slots
            .filter((s) => s.class_id === c.id)
            .map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg bg-paper px-3 py-2 text-sm">
                <span>
                  {t.common.weekdays[s.weekday - 1]} · {hhmm(s.start_time)}–{hhmm(s.end_time)}
                </span>
                <button type="button" onClick={() => removeSlot(s.id)} className="text-red-600">
                  {t.common.remove}
                </button>
              </div>
            ))}
          <AddSlotRow onAdd={(d, st, en) => addSlot(c.id, d, st, en)} />
        </section>
      ))}
    </div>
  );
}

function AddSlotRow({
  onAdd,
}: {
  onAdd: (weekday: number, start: string, end: string) => Promise<boolean>;
}) {
  const t = useT();
  const [weekday, setWeekday] = useState(1);
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState(addMinutes("10:00", DEFAULT_LECTURE_MINUTES));
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    await onAdd(weekday, start, end);
    setBusy(false);
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <select
        value={weekday}
        onChange={(e) => setWeekday(Number(e.target.value))}
        className={`${inputClass} col-span-2 min-w-0`}
        aria-label={t.schedule.day}
      >
        {t.common.weekdays.map((d, i) => (
          <option key={i} value={i + 1}>
            {d}
          </option>
        ))}
      </select>
      <TimeSelect
        label={t.schedule.start}
        value={start}
        onChange={(v) => {
          setStart(v);
          setEnd(addMinutes(v, DEFAULT_LECTURE_MINUTES));
        }}
      />
      <TimeSelect label={t.schedule.end} value={end} onChange={setEnd} />
      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="col-span-2 h-11 rounded-xl bg-brand-50 font-semibold text-accent-strong transition active:scale-[0.98] disabled:opacity-60"
      >
        {busy ? t.common.adding : t.schedule.add}
      </button>
    </div>
  );
}
