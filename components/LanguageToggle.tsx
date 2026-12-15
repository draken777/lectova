"use client";

import { NOTE_LANGUAGES, type NoteLanguage } from "@/lib/language";

/** Segmented control: which language the AI writes the note in. */
export default function LanguageToggle({
  value,
  onChange,
  disabled,
}: {
  value: NoteLanguage;
  onChange: (lang: NoteLanguage) => void;
  disabled?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Note language" className="grid grid-cols-3 gap-1 rounded-xl bg-ink/[0.05] p-1">
      {NOTE_LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          role="radio"
          aria-checked={value === l.code}
          disabled={disabled}
          onClick={() => onChange(l.code)}
          className={`h-10 rounded-lg text-sm font-semibold transition disabled:opacity-60 ${
            value === l.code ? "bg-surface text-ink shadow-sm dark:bg-ink/15" : "text-muted"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
