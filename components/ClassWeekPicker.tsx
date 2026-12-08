"use client";

import { MAX_WEEK } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";
import { card, inputClass } from "@/components/ui";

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
    <div className={`${card} flex flex-col gap-3 p-4`}>
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl"
          style={{ backgroundColor: selected ? selected.color : "rgb(0 0 0 / 0.06)" }}
          aria-hidden
        >
          {selected ? selected.emoji : "?"}
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold text-ink">
            {selected ? `${selected.name} · Week ${weekNumber}` : "Which class is this?"}
          </p>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
      </div>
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
