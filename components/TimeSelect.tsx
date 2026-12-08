"use client";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

type Props = {
  value: string; // "HH:MM"
  onChange: (value: string) => void;
  label: string;
};

/** 24-hour time picker: hour + minute (5-minute steps). Uses plain selects so phones show their own wheel. */
export default function TimeSelect({ value, onChange, label }: Props) {
  const [h, m] = value.split(":");
  // Round odd minutes (e.g. from older data) down to the nearest 5 so the select can show them.
  const minute = String(Math.floor(Number(m) / 5) * 5).padStart(2, "0");
  const selectClass =
    "min-w-0 flex-1 appearance-none bg-transparent py-3 text-center text-base outline-none";

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <div className="flex items-center rounded-xl border border-gray-300 bg-white px-2 focus-within:ring-2 focus-within:ring-indigo-500">
        <select
          aria-label={`${label} hour`}
          value={h}
          onChange={(e) => onChange(`${e.target.value}:${minute}`)}
          className={selectClass}
        >
          {HOURS.map((hh) => (
            <option key={hh} value={hh}>
              {hh}
            </option>
          ))}
        </select>
        <span className="font-semibold text-gray-400">:</span>
        <select
          aria-label={`${label} minute`}
          value={minute}
          onChange={(e) => onChange(`${h}:${e.target.value}`)}
          className={selectClass}
        >
          {MINUTES.map((mm) => (
            <option key={mm} value={mm}>
              {mm}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
