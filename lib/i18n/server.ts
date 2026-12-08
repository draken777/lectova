import "server-only";
import { cookies, headers } from "next/headers";
import { getDict, isLocale, localeFromHeader, LOCALE_COOKIE, type Locale } from "@/lib/i18n";

/** The visitor's UI language: their saved choice (cookie), else their browser language. */
export async function getLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  return localeFromHeader((await headers()).get("accept-language"));
}

export async function getT() {
  return getDict(await getLocale());
}
