// Languages the AI can write notes in.
export const NOTE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "az", label: "Azərbaycanca" },
  { code: "ru", label: "Русский" },
] as const;

export type NoteLanguage = (typeof NOTE_LANGUAGES)[number]["code"];

export function toNoteLanguage(value: unknown): NoteLanguage {
  return value === "az" || value === "ru" ? value : "en";
}
