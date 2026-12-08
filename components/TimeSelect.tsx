"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";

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
  const t = useT();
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
      <span className="text-xs font-medium text-muted">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={label}
        aria-expanded={open}
        className={`h-12 rounded-xl border bg-white px-4 text-center text-base font-semibold tabular-nums transition ${open ? "border-brand-500 ring-4 ring-brand-100" : "border-black/10"}`}
      >
        {h}:{minute}
      </button>

      {open && (
        <div className="absolute top-full left-0 z-20 mt-1 w-full min-w-[9rem] rounded-2xl border border-black/5 bg-white p-2 shadow-[0_16px_40px_-12px_rgb(25_24_39/0.3)]">
          <div className="grid grid-cols-2 gap-1">
            <Column
              items={HOURS}
              selected={h}
              onPick={(hh) => onChange(`${hh}:${minute}`)}
              ariaLabel={`${label}: ${t.schedule.hour}`}
            />
            <Column
              items={MINUTES}
              selected={minute}
              onPick={(mm) => onChange(`${h}:${mm}`)}
              ariaLabel={`${label}: ${t.schedule.minute}`}
            />
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-2 h-10 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white active:scale-[0.98]"
          >
            {t.common.done}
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
          className={`block h-10 w-full rounded-lg text-center text-base tabular-nums ${it === selected ? "bg-brand-600 font-semibold text-white" : "hover:bg-paper"}`}
        >
          {it}
        </button>
      ))}
    </div>
  );
}
