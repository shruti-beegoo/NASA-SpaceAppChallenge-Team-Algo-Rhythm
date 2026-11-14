"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getStoredLocale, persistLocale, translations, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({ locale: "en", setLocale: () => undefined });

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Keep the server and first client render identical; localStorage is read
  // immediately after hydration to avoid an SSR/client text mismatch.
  const [locale, setLocaleState] = useState<Locale>("en");
  useEffect(() => {
    const update = (event?: Event) => setLocaleState((event as CustomEvent<Locale> | undefined)?.detail ?? getStoredLocale());
    update();
    window.addEventListener("astrapulse-locale-change", update);
    return () => window.removeEventListener("astrapulse-locale-change", update);
  }, []);
  const value = useMemo(() => ({ locale, setLocale: (next: Locale) => { persistLocale(next); setLocaleState(next); } }), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const { locale, setLocale } = useContext(LocaleContext);
  return { locale, setLocale, copy: translations[locale] };
}
