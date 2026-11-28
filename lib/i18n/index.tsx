"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en } from "./en";
import { kk } from "./kk";
import { ru } from "./ru";

export type Lang = "ru" | "kk" | "en";
export const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: "ru", label: "RU", name: "Русский" },
  { code: "kk", label: "KZ", name: "Қазақша" },
  { code: "en", label: "EN", name: "English" },
];
/** Pre-rendered HTML uses this language; the visitor's choice is applied on load. */
export const DEFAULT_LANG: Lang = "ru";
const KEY = "tp-lang";

const DICTS: Record<Lang, Partial<Record<string, string>>> = { en, ru, kk };

/** Fallback chain: Kazakh → Russian → English. */
export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = DICTS[lang][key] ?? (lang === "kk" ? DICTS.ru[key] : undefined) ?? DICTS.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Translatable database content: entity.translations[lang][field] with the same fallback chain. */
export type Translations = Partial<Record<Lang, Record<string, unknown>>>;
export function loc<T extends { translations?: Translations | null }>(entity: T | null | undefined, field: keyof T & string, lang: Lang): string {
  if (!entity) return "";
  const tr = entity.translations ?? {};
  const pick = (l: Lang) => {
    const v = tr[l]?.[field];
    return typeof v === "string" && v.trim() ? v : undefined;
  };
  const base = entity[field];
  return pick(lang) ?? (lang === "kk" ? pick("ru") : undefined) ?? (typeof base === "string" ? base : "") ?? "";
}
export function locList<T extends { translations?: Translations | null }>(entity: T, field: keyof T & string, lang: Lang): string[] {
  const tr = entity.translations ?? {};
  const pick = (l: Lang) => {
    const v = tr[l]?.[field];
    return Array.isArray(v) && v.length ? (v as string[]) : undefined;
  };
  const base = entity[field];
  return pick(lang) ?? (lang === "kk" ? pick("ru") : undefined) ?? (Array.isArray(base) ? (base as string[]) : []);
}

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}
const I18nCtx = createContext<Ctx>({ lang: DEFAULT_LANG, setLang: () => undefined, t: (k, v) => translate(DEFAULT_LANG, k, v) });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = new URLSearchParams(window.location.search).get("lang") || localStorage.getItem(KEY);
    } catch {
      /* storage unavailable */
    }
    if (saved === "ru" || saved === "kk" || saved === "en") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "kk" ? "kk" : lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  }, []);
  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (k, v) => translate(lang, k, v) }), [lang, setLang]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export const useI18n = () => useContext(I18nCtx);

/** Locale for number/date formatting. */
export const intlLocale = (l: Lang) => (l === "kk" ? "kk-KZ" : l === "ru" ? "ru-RU" : "en-GB");

/** Variant colour names come from the database (English); known names are translated. */
export function colourLabel(lang: Lang, name: string): string {
  const key = `colour.${name}`;
  const v = translate(lang, key);
  return v === key ? name : v;
}
