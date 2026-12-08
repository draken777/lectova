"use client";

import { CLASS_COLORS, CLASS_EMOJIS } from "@/lib/types";
import { inputClass } from "@/components/ui";
import { useT } from "@/components/I18nProvider";

export type ClassDraft = { name: string; emoji: string; color: string };

type Props = {
  value: ClassDraft;
  onChange: (next: ClassDraft) => void;
  autoFocus?: boolean;
};

/** Name, emoji and color pickers for a class. Used when adding and editing. */
export default function ClassFields({ value, onChange, autoFocus }: Props) {
  const t = useT();
  return (
    <>
      <input
        value={value.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
        placeholder={t.classes.placeholder}
        aria-label={t.classes.name}
        maxLength={40}
        autoFocus={autoFocus}
        className={inputClass}
      />
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.classes.emoji}>
        {CLASS_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => onChange({ ...value, emoji: em })}
            aria-pressed={value.emoji === em}
            className={`h-10 w-10 rounded-lg text-xl ${value.emoji === em ? "bg-brand-100 ring-2 ring-brand-500" : "bg-paper"}`}
          >
            {em}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.classes.color}>
        {CLASS_COLORS.map((col) => (
          <button
            key={col}
            type="button"
            onClick={() => onChange({ ...value, color: col })}
            aria-label={`${t.classes.color} ${col}`}
            aria-pressed={value.color === col}
            className={`h-8 w-8 rounded-full ${value.color === col ? "ring-2 ring-ink ring-offset-2" : ""}`}
            style={{ backgroundColor: col }}
          />
        ))}
      </div>
    </>
  );
}
