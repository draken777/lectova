"use client";

import { useEffect, useRef, useState } from "react";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

type Props = {
  value: string; // "HH:MM"
  onChange: (value: string) => void;
  label: string;
};

/**
 * 24-hour time picker. One tap opens hours and minutes side by side,
 * in two aligned scroll columns (minutes in 5-minute steps).
 */
export default function TimeSelect({ value, onChange, label }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [h, m] = value.split(":");
  const minute = String(Math.floor(Number(m) / 5) * 5).padStart(2, "0");

  // Close when tapping outside the picker.
  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`${label} time`}
        aria-expanded={open}
        className={`rounded-xl border bg-white px-4 py-3 text-center text-base font-semibold tabular-nums ${open ? "border-indigo-500 ring-2 ring-indigo-500" : "border-gray-300"}`}
      >
        {h}:{minute}
      </button>

      {open && (
        <div className="absolute top-full left-0 z-20 mt-1 w-full min-w-[9rem] rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
          <div className="grid grid-cols-2 gap-1">
            <Column
              items={HOURS}
              selected={h}
              onPick={(hh) => onChange(`${hh}:${minute}`)}
              ariaLabel={`${label} hour`}
            />
            <Column
              items={MINUTES}
              selected={minute}
              onPick={(mm) => onChange(`${h}:${mm}`)}
              ariaLabel={`${label} minute`}
            />
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

function Column({
  items,
  selected,
  onPick,
  ariaLabel,
}: {
  items: string[];
  selected: string;
  onPick: (v: string) => void;
  ariaLabel: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  // When the picker opens, scroll the selected value to the middle.
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (list && el) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.clientHeight / 2;
  }, []);

  return (
    <div ref={listRef} role="listbox" aria-label={ariaLabel} className="relative h-48 overflow-y-auto overscroll-contain">
      {items.map((it) => (
        <button
          key={it}
          type="button"
          role="option"
          aria-selected={it === selected}
          onClick={() => onPick(it)}
          className={`block h-10 w-full rounded-lg text-center text-base tabular-nums ${it === selected ? "bg-indigo-600 font-semibold text-white" : "hover:bg-gray-100"}`}
        >
          {it}
        </button>
      ))}
    </div>
  );
}
