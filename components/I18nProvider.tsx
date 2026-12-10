"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useTransition, type ReactNode } from "react";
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

/**
 * Switch the UI language: saved in a cookie for a year, then the page re-renders on the server.
 * Only one switch runs at a time: each switch is a full server re-render (router.refresh), so
 * rapid taps used to pile up refreshes and freeze the page. `pending` stays true until the new
 * language has rendered; taps while pending, or on the current language, are ignored.
 */
export function useSetLocale() {
  const router = useRouter();
  const current = useLocale();
  const [pending, startTransition] = useTransition();
  const busy = useRef(false);
  useEffect(() => {
    if (!pending) busy.current = false;
  }, [pending]);

  const setLocale = useCallback(
    (locale: Locale) => {
      if (busy.current || locale === current) return;
      busy.current = true;
      document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
      startTransition(() => router.refresh());
    },
    [current, router],
  );

  return { setLocale, pending };
}
