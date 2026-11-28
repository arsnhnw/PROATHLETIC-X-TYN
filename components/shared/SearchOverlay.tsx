"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { searchAll } from "@/lib/data/catalog";
import { effectivePrice, formatMoney, primaryImages } from "@/lib/format";
import { useEscape, useLockBody } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Brand, Product } from "@/lib/types";
import { Img } from "./Img";
import { cx, type Styles } from "./types";

interface Props {
  open: boolean;
  onClose: () => void;
  styles: Styles;
  brand: Brand;
  suggestions: string[];
  placeholder?: string;
}

/** Predictive search. Results prefer the current brand but include both. */
/** placeholder is an i18n key. */
export function SearchOverlay({ open, onClose, styles: s, brand, suggestions, placeholder = "search.placeholder" }: Props) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const close = useCallback(() => onClose(), [onClose]);
  useLockBody(open);
  useEscape(close, open);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 60);
  }, [open]);

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      searchAll(q)
        .then((r) => alive && setResults([...r.filter((p) => p.brand === brand), ...r.filter((p) => p.brand !== brand)].slice(0, 8)))
        .catch(() => alive && setResults([]))
        .finally(() => alive && setLoading(false));
    }, 160);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, brand]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    close();
    router.push(`/search/?q=${encodeURIComponent(q.trim())}&from=${brand}`);
  }

  return (
    <div className={cx(s.searchRoot, open && s.searchOpen)} aria-hidden={!open}>
      <div className={s.searchOverlay} onClick={close} />
      <div className={s.searchPanel} role="dialog" aria-modal="true" aria-label={t("search.title")}>
        <form onSubmit={submit} className={s.searchForm} role="search">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="1.8" /></svg>
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(placeholder)} aria-label={t("search.title")} type="search" />
          <button type="button" onClick={close} className={s.searchClose}>{t("common.close")}</button>
        </form>
        <div className={s.searchBody}>
          {!q.trim() ? (
            <div className={s.searchSuggest}>
              <p className={s.searchLabel}>{t("search.popular")}</p>
              <ul>
                {suggestions.map((t) => (
                  <li key={t}><button type="button" onClick={() => setQ(t)}>{t}</button></li>
                ))}
              </ul>
            </div>
          ) : loading && results.length === 0 ? (
            <p className={s.searchMsg}>{t("search.searching")}</p>
          ) : results.length === 0 ? (
            <p className={s.searchMsg}>{t("search.none", { q })}</p>
          ) : (
            <>
              <p className={s.searchLabel}>{t("search.products")}</p>
              <ul className={s.searchResults}>
                {results.map((p) => (
                  <li key={p.id}>
                    <Link prefetch={false} href={`/${p.brand}/products/${p.slug}/`} onClick={close}>
                      <Img src={primaryImages(p).main} alt={loc(p, "name", lang)} />
                      <span className={s.searchBrand}>{p.brand === "tyn" ? "TYN" : "PROATHLETIC"}</span>
                      <span className={s.searchName}>{loc(p, "name", lang)}</span>
                      <span className={s.searchPrice}>{formatMoney(effectivePrice(p), p.currency)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" className={s.searchAll} onClick={submit}>{t("search.viewAll", { q })}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
