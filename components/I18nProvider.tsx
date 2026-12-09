"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { getDict, LOCALE_COOKIE, type Locale } from "@/lib/i18n";
import "@/lib/install"; // starts listening for Chrome's install event on every page

const LocaleContext = createContext<Locale>("en");

/** Gives client components the UI language chosen on the server. */
export default function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

/** UI text in the current language, e.g. const t = useT(); t.common.save */
export function useT() {
  return getDict(useLocale());
}

/** Switch the UI language: saved in a cookie for a year, then the page re-renders. */
export function useSetLocale() {
  const router = useRouter();
  return (locale: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
}
