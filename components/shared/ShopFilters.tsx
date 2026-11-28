"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { applyPreset, EMPTY_FILTERS, facetOptions, filterProducts, readFilters, SORT_OPTIONS, toggle, writeFilters, type FilterState, type Preset } from "@/lib/catalog-logic";
import { formatMoney } from "@/lib/format";
import { useEscape, useLockBody } from "@/lib/hooks";
import { colourLabel, loc, useI18n } from "@/lib/i18n";
import type { Category, Collection, Product } from "@/lib/types";
import { cx, type Styles } from "./types";

/**
 * URL-synced filter state (shareable, back-button friendly).
 * Reads window.location after mount instead of useSearchParams so the full,
 * unfiltered grid is still pre-rendered into the static HTML for SEO.
 */
export function useShopState(all: Product[], preset: Preset, fixed?: { category?: string; collection?: string }) {
  const [filters, setState] = useState<FilterState>(EMPTY_FILTERS);
  useEffect(() => {
    const read = () => setState(readFilters(new URLSearchParams(window.location.search)));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const base = useMemo(() => {
    let list = applyPreset(all, preset);
    if (fixed?.category) list = list.filter((p) => p.category === fixed.category);
    if (fixed?.collection) list = list.filter((p) => p.collections.includes(fixed.collection as string));
    return list;
  }, [all, preset, fixed?.category, fixed?.collection]);
  const facets = useMemo(() => facetOptions(base), [base]);
  const products = useMemo(() => filterProducts(base, filters), [base, filters]);
  const setFilters = useCallback((next: FilterState) => {
    setState(next);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${writeFilters(next)}`);
  }, []);
  return { filters, setFilters, products, facets, total: base.length };
}

interface PanelProps {
  styles: Styles;
  open: boolean;
  onClose: () => void;
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  facets: ReturnType<typeof facetOptions>;
  categories: Category[];
  collections: Collection[];
  showCategories: boolean;
  showCollections: boolean;
  resultCount: number;
  currency?: string;
}

/** Filter panel: sidebar on desktop, drawer on mobile (layout decided by brand CSS). */
export function FilterPanel({ styles: s, open, onClose, filters: f, setFilters, facets, categories, collections, showCategories, showCollections, resultCount, currency = "KZT" }: PanelProps) {
  const close = useCallback(() => onClose(), [onClose]);
  const { t, lang } = useI18n();
  useEscape(close, open);
  useLockBody(open);
  const set = (patch: Partial<FilterState>) => setFilters({ ...f, ...patch });
  const steps = useMemo(() => {
    const m = facets.maxPrice;
    if (!m) return [];
    return [0.25, 0.5, 0.75].map((r) => Math.round((m * r) / 1000) * 1000).filter((v, i, a) => v > 0 && a.indexOf(v) === i);
  }, [facets.maxPrice]);

  return (
    <>
      <div className={cx(s.filterOverlay, open && s.filterOverlayOn)} onClick={close} aria-hidden />
      <aside className={cx(s.filters, open && s.filtersOpen)} aria-label={t("filter.title")}>
        <div className={s.filtersHead}>
          <p>{t("filter.title")}</p>
          <button type="button" onClick={close} aria-label={t("common.close")}>✕</button>
        </div>
        <div className={s.filtersBody}>
          <fieldset className={s.fGroup}>
            <legend>{t("filter.sortBy")}</legend>
            {SORT_OPTIONS.map((o) => (
              <label key={o.value} className={s.fOption}>
                <input type="radio" name="sort" checked={f.sort === o.value} onChange={() => set({ sort: o.value })} />
                <span>{t(o.label)}</span>
              </label>
            ))}
          </fieldset>
          {showCategories && categories.length > 0 && (
            <fieldset className={s.fGroup}>
              <legend>{t("filter.category")}</legend>
              {categories.map((c) => (
                <label key={c.id} className={s.fOption}>
                  <input type="checkbox" checked={f.categories.includes(c.slug)} onChange={() => set({ categories: toggle(f.categories, c.slug) })} />
                  <span>{loc(c, "name", lang)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {showCollections && collections.length > 0 && (
            <fieldset className={s.fGroup}>
              <legend>{t("filter.collection")}</legend>
              {collections.map((c) => (
                <label key={c.id} className={s.fOption}>
                  <input type="checkbox" checked={f.collections.includes(c.slug)} onChange={() => set({ collections: toggle(f.collections, c.slug) })} />
                  <span>{loc(c, "name", lang)}</span>
                </label>
              ))}
            </fieldset>
          )}
          {facets.sizes.length > 0 && (
            <fieldset className={s.fGroup}>
              <legend>{t("filter.size")}</legend>
              <div className={s.fSizes}>
                {facets.sizes.map((sz) => (
                  <button key={sz} type="button" aria-pressed={f.sizes.includes(sz)} className={cx(s.fSize, f.sizes.includes(sz) && s.fSizeOn)} onClick={() => set({ sizes: toggle(f.sizes, sz) })}>
                    {sz}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {facets.colors.length > 0 && (
            <fieldset className={s.fGroup}>
              <legend>{t("filter.colour")}</legend>
              <div className={s.fColors}>
                {facets.colors.map((c) => (
                  <button key={c.name} type="button" aria-pressed={f.colors.includes(c.name)} className={cx(s.fColor, f.colors.includes(c.name) && s.fColorOn)} onClick={() => set({ colors: toggle(f.colors, c.name) })}>
                    <i style={{ background: c.hex ?? "#ccc" }} />
                    {colourLabel(lang, c.name)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset className={s.fGroup}>
            <legend>{t("filter.price")}</legend>
            <label className={s.fOption}>
              <input type="radio" name="price" checked={f.maxPrice == null} onChange={() => set({ maxPrice: null })} />
              <span>{t("filter.anyPrice")}</span>
            </label>
            {steps.map((v) => (
              <label key={v} className={s.fOption}>
                <input type="radio" name="price" checked={f.maxPrice === v} onChange={() => set({ maxPrice: v })} />
                <span>{t("filter.upTo", { amount: formatMoney(v, currency) })}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className={s.fGroup}>
            <legend>{t("filter.availability")}</legend>
            <label className={s.fOption}>
              <input type="checkbox" checked={f.inStock} onChange={() => set({ inStock: !f.inStock })} />
              <span>{t("filter.inStock")}</span>
            </label>
            <label className={s.fOption}>
              <input type="checkbox" checked={f.onlySale} onChange={() => set({ onlySale: !f.onlySale })} />
              <span>{t("filter.onSale")}</span>
            </label>
          </fieldset>
        </div>
        <div className={s.filtersFoot}>
          <button type="button" className={s.fClear} onClick={() => setFilters({ ...EMPTY_FILTERS, sort: f.sort })}>{t("filter.clear")}</button>
          <button type="button" className={s.fApply} onClick={close}>{t("filter.show", { n: resultCount })}</button>
        </div>
      </aside>
    </>
  );
}
