"use client";

import { LANGS, useI18n } from "@/lib/i18n";
import { cx, type Styles } from "./types";

/** Language switcher; each brand styles it with its own CSS module. */
export function LangSwitch({ styles: s, className }: { styles: Styles; className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className={cx(s.lang, className)} role="group" aria-label={t("common.language")}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} title={l.name} className={cx(s.langBtn, lang === l.code && s.langOn)} onClick={() => setLang(l.code)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
