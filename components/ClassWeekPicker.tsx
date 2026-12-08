"use client";

import { MAX_WEEK } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";
import { inputClass } from "@/components/ui";

type Props = {
  classes: ClassRow[];
  classId: string;
  weekNumber: number;
  topic: string;
  /** Shown above the dropdowns, e.g. "Detected from your schedule". */
  hint?: string;
  onChange: (v: { classId: string; weekNumber: number; topic: string }) => void;
};

/** Editable class + week dropdowns and an optional topic. */
export default function ClassWeekPicker({ classes, classId, weekNumber, topic, hint, onChange }: Props) {
  const selected = classes.find((c) => c.id === classId);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      {selected ? (
        <p className="text-lg font-bold">
          {selected.emoji} {selected.name} · Week {weekNumber}
        </p>
      ) : (
        <p className="font-semibold text-gray-700">Which class is this?</p>
      )}
      {hint && <p className="-mt-2 text-xs text-gray-500">{hint}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
        <select
          aria-label="Class"
          value={classId}
          onChange={(e) => onChange({ classId: e.target.value, weekNumber, topic })}
          className={`${inputClass} min-w-0`}
        >
          <option value="" disabled>
            Pick a class
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Week"
          value={weekNumber}
          onChange={(e) => onChange({ classId, weekNumber: Number(e.target.value), topic })}
          className={`${inputClass} min-w-0`}
        >
          {Array.from({ length: MAX_WEEK }, (_, i) => i + 1).map((w) => (
            <option key={w} value={w}>
              Week {w}
            </option>
          ))}
        </select>
      </div>
      <input
        value={topic}
        onChange={(e) => onChange({ classId, weekNumber, topic: e.target.value })}
        placeholder="Topic (optional, AI will suggest one)"
        maxLength={80}
        className={inputClass}
      />
    </div>
  );
}
