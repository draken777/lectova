// UI languages. Text lives in en.ts / az.ts / ru.ts; pick one with getDict(locale).
import en from "./en";
import az from "./az";
import ru from "./ru";

export type Dict = typeof en;

export const LOCALES = [
  { code: "en", label: "English", short: "EN", intl: "en-GB" },
  { code: "az", label: "Azərbaycanca", short: "AZ", intl: "az-Latn-AZ" },
  { code: "ru", label: "Русский", short: "RU", intl: "ru-RU" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const LOCALE_COOKIE = "lang";

const DICTS: Record<Locale, Dict> = { en, az, ru };

export function getDict(locale: Locale): Dict {
  return DICTS[locale];
}

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "az" || value === "ru";
}

/** For dates: "az" → "az-Latn-AZ" etc. */
export function intlLocale(locale: Locale) {
  return LOCALES.find((l) => l.code === locale)!.intl;
}

/** First visit: use the browser's language if we support it (Accept-Language header). */
export function localeFromHeader(header: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}
