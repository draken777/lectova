"use client";

import { useState } from "react";
import { MAX_WEEK } from "@/lib/autosort";
import { GENERAL_CLASS, isGeneralClass, type ClassRow } from "@/lib/types";
import { NOTE_LANGUAGES, type NoteLanguage } from "@/lib/language";
import { useT } from "@/components/I18nProvider";
import LanguageToggle from "@/components/LanguageToggle";
import { card, inputClass } from "@/components/ui";

type Props = {
  classes: ClassRow[];
  classId: string;
  weekNumber: number;
  topic: string;
  language: NoteLanguage;
  disabled?: boolean;
  onChange: (v: { classId: string; weekNumber: number; topic: string }) => void;
  onLanguage: (lang: NoteLanguage) => void;
};

/** Where the note goes, in short lines: "Saving to PP1 · Week 13  Change", "Notes in English  Change",
 *  and an optional topic. "Change" opens the dropdowns / language switch right there. */
export default function ClassWeekPicker({ classes, classId, weekNumber, topic, language, disabled, onChange, onLanguage }: Props) {
  // No class picked = the note goes into "General" (created automatically when needed).
  const t = useT();
  const [open, setOpen] = useState<"class" | "language" | null>(null);
  const hasGeneral = classes.some(isGeneralClass);
  const selected = classes.find((c) => c.id === classId) ?? { ...GENERAL_CLASS, name: t.common.general, id: "" };
  const langLabel = NOTE_LANGUAGES.find((l) => l.code === language)?.label ?? "";
  const toggle = (which: "class" | "language") => setOpen((o) => (o === which ? null : which));
  const changeButton = (which: "class" | "language") => (
    <button
      type="button"
      onClick={() => toggle(which)}
      disabled={disabled}
      aria-expanded={open === which}
      className="-mr-2 h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-brand-600 active:bg-brand-50 disabled:opacity-60"
    >
      {open === which ? t.common.done : t.snap.change}
    </button>
  );

  return (
    <div className={`${card} flex flex-col divide-y divide-black/5`}>
      <div className="flex flex-col gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
            style={{ background: `linear-gradient(145deg, ${selected.color}, color-mix(in oklab, ${selected.color} 70%, black))` }}
            aria-hidden
          >
            {selected.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{t.snap.savingTo}</p>
            <p className="truncate font-bold text-ink">
              {selected.name} · {t.common.week(weekNumber)}
            </p>
          </div>
          {changeButton("class")}
        </div>
        {open === "class" && (
          <div className="lv-rise grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
            <select
              aria-label={t.note.class}
              value={classId}
              onChange={(e) => onChange({ classId: e.target.value, weekNumber, topic })}
              className={`${inputClass} min-w-0`}
            >
              {!hasGeneral && (
                <option value="">
                  {GENERAL_CLASS.emoji} {t.common.general}
                </option>
              )}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label={t.note.weekLabel}
              value={weekNumber}
              onChange={(e) => onChange({ classId, weekNumber: Number(e.target.value), topic })}
              className={`${inputClass} min-w-0`}
            >
              {Array.from({ length: MAX_WEEK }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  {t.common.week(w)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center text-xl" aria-hidden>
            🌐
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{t.snap.notesIn}</p>
            <p className="truncate font-bold text-ink">{langLabel}</p>
          </div>
          {changeButton("language")}
        </div>
        {open === "language" && (
          <div className="lv-rise">
            <LanguageToggle value={language} onChange={onLanguage} disabled={disabled} />
          </div>
        )}
      </div>

      <label className="flex items-center gap-3 px-4 py-1">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center text-xl" aria-hidden>
          🏷️
        </span>
        <input
          value={topic}
          onChange={(e) => onChange({ classId, weekNumber, topic: e.target.value })}
          placeholder={t.snap.topicPlaceholder}
          aria-label={t.note.topic}
          maxLength={80}
          className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted/70"
        />
      </label>
    </div>
  );
}
