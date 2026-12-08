"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { WEEKDAYS, type ClassRow, type SlotRow } from "@/lib/types";
import { errorText, inputClass } from "@/components/ui";

const hhmm = (t: string) => t.slice(0, 5);

/** Lectures at our university last 1h15m, so the end time defaults to start + 75 min. */
export const DEFAULT_LECTURE_MINUTES = 75;

export function addMinutes(time: string, minutes: number) {
  const [h, m] = time.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Weekly time slots for each class, e.g. PP1 · Mon 10:00–11:50. */
export default function ScheduleGrid() {
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
      if (c.error || s.error) setError("Couldn't load your schedule. Refresh the page.");
      setClasses((c.data ?? []) as ClassRow[]);
      setSlots((s.data ?? []) as SlotRow[]);
      setLoading(false);
    }
    load();
  }, []);

  async function addSlot(classId: string, weekday: number, start: string, end: string) {
    setError(null);
    if (!start || !end || end <= start) {
      setError("End time must be after start time.");
      return false;
    }
    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError("You're logged out. Please log in again.");
      return false;
    }
    const { data, error } = await supabase
      .from("class_slots")
      .insert({ class_id: classId, user_id: auth.user.id, weekday, start_time: start, end_time: end })
      .select("id, class_id, weekday, start_time, end_time")
      .single();
    if (error || !data) {
      setError("Couldn't save the time. Try again.");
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
    if (error) return setError("Couldn't remove the time. Try again.");
    setSlots((prev) => prev.filter((s) => s.id !== id));
  }

  if (loading) return <p className="text-gray-400">Loading…</p>;
  if (classes.length === 0) return <p className="text-gray-500">Add a class first.</p>;

  return (
    <div className="flex flex-col gap-4">
      {error && <p className={errorText}>{error}</p>}
      {classes.map((c) => (
        <section
          key={c.id}
          className="flex flex-col gap-2 rounded-xl bg-white p-4 shadow-sm"
          style={{ borderLeft: `6px solid ${c.color}` }}
        >
          <h3 className="font-semibold">
            {c.emoji} {c.name}
          </h3>
          {slots
            .filter((s) => s.class_id === c.id)
            .map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm">
                <span>
                  {WEEKDAYS[s.weekday - 1]} · {hhmm(s.start_time)}–{hhmm(s.end_time)}
                </span>
                <button type="button" onClick={() => removeSlot(s.id)} className="text-red-600">
                  Remove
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
        aria-label="Day"
      >
        {WEEKDAYS.map((d, i) => (
          <option key={d} value={i + 1}>
            {d}
          </option>
        ))}
      </select>
      <input type="time" value={start} onChange={(e) => {
          setStart(e.target.value);
          if (e.target.value) setEnd(addMinutes(e.target.value, DEFAULT_LECTURE_MINUTES));
        }} className={`${inputClass} min-w-0 px-2`} aria-label="Start" />
      <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={`${inputClass} min-w-0 px-2`} aria-label="End" />
      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="col-span-2 rounded-xl bg-indigo-50 py-2.5 font-semibold text-indigo-700 disabled:opacity-60"
      >
        {busy ? "Adding…" : "+ Add time"}
      </button>
    </div>
  );
}
