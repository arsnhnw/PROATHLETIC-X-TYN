"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cx } from "@/components/shared/types";
import { activeFilterCount, EMPTY_STATE, facets as facetsOf, filterProducts, productsInView, readState, SORT_OPTIONS, sortProducts, usePageSize, VIEWS, writeState, type SortKey, type StoreState } from "@/lib/catalog-logic";
import { getStore } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/format";
import { useLive } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Catalog } from "@/lib/types";
import { StoreCard } from "./StoreCard";
import { StoreFilters, type CategoryOption } from "./StoreFilters";
import s from "@/styles/store/catalog.module.css";

/** Reports the address bar to the catalogue; kept apart so the product grid itself is pre-rendered. */
function UrlState({ onChange }: { onChange: (s: StoreState) => void }) {
  const query = useSearchParams().toString();
  useEffect(() => onChange(readState(new URLSearchParams(query))), [query, onChange]);
  return null;
}

/** One catalogue for both brands: switches, filters, sorting, numbered pages. The state lives in the URL. */
export function StoreCatalog({ store: s0 }: { store: Catalog }) {
  const { data: store, error } = useLive(s0, getStore);
  const { t, lang } = useI18n();
  const [f, setF] = useState<StoreState>(EMPTY_STATE);
  const top = useRef<HTMLElement>(null);

  const go = useCallback((next: StoreState, how: "push" | "replace") => {
    setF(next);
    const q = writeState(next);
    window.history[how === "push" ? "pushState" : "replaceState"](null, "", q ? `?${q}` : window.location.pathname);
  }, []);
  const toTop = () => top.current && top.current.getBoundingClientRect().top < 0 && top.current.scrollIntoView();
  const set = (patch: Partial<StoreState>) => go({ ...f, page: 1, ...patch }, "replace");

  const inView = useMemo(() => productsInView(store.products, f.view), [store.products, f.view]);
  const found = useMemo(() => sortProducts(filterProducts(inView, f), f.sort), [inView, f]);
  const facets = useMemo(() => facetsOf(inView, f), [inView, f]);

  // "accessories" exists in both brands: one entry in the filter
  const categories = useMemo<CategoryOption[]>(() => {
    const map = new Map<string, string>();
    for (const c of store.categories) if (facets.categories.has(c.slug) && !map.has(c.slug)) map.set(c.slug, loc(c, "name", lang));
    return [...map].map(([slug, name]) => ({ slug, name }));
  }, [store.categories, facets.categories, lang]);

  const collections = useMemo(
    () => store.collections.filter((c) => (!f.brand || c.brand === f.brand) && productsInView(store.products, "collection").some((p) => p.brand === c.brand && p.collections.includes(c.slug))),
    [store, f.brand],
  );
  const chosenCollection = store.collections.find((c) => c.slug === f.collection);

  const size = usePageSize();
  const pages = Math.max(1, Math.ceil(found.length / size));
  const page = Math.min(f.page, pages);
  const shown = found.slice((page - 1) * size, page * size);
  const turn = (n: number) => { if (n >= 1 && n <= pages) { go({ ...f, page: n }, "push"); toTop(); } };
  // phones: swipe the grid sideways to turn the page
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipe = (e: React.TouchEvent) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.changedTouches[0].clientY - from.y)) turn(page + (dx < 0 ? 1 : -1));
  };
  const clear = () => go({ ...EMPTY_STATE, view: f.view, sort: f.sort }, "replace");
  const label = (v: (typeof VIEWS)[number]) => t(`store.${v}`);

  // one brand on screen (its tab or the brand filter) → its own colours; both → each card wears its brand's
  const theme = f.view === "tyn" || f.view === "proathletic" ? f.view : f.brand ?? "all";

  const chips: { key: string; text: string; off: Partial<StoreState> }[] = [
    ...f.categories.map((c) => ({ key: `c-${c}`, text: categories.find((x) => x.slug === c)?.name ?? c, off: { categories: f.categories.filter((x) => x !== c) } })),
    ...f.sizes.map((z) => ({ key: `s-${z}`, text: z, off: { sizes: f.sizes.filter((x) => x !== z) } })),
    ...(f.maxPrice != null ? [{ key: "max", text: t("filter.upTo", { amount: formatMoney(f.maxPrice) }), off: { maxPrice: null } }] : []),
    ...(f.brand ? [{ key: "brand", text: f.brand.toUpperCase(), off: { brand: null } }] : []),
    ...(f.onlySale ? [{ key: "sale", text: t("filter.onSale"), off: { onlySale: false } }] : []),
    ...(f.collection && f.view !== "collection" ? [{ key: "col", text: chosenCollection ? loc(chosenCollection, "name", lang) : f.collection, off: { collection: null } }] : []),
  ];

  return (
    <section ref={top} id="catalog" data-theme={theme} className={cx(s.catalog, (chips.length > 0 || (f.view === "collection" && collections.length > 1)) && s.extra)} aria-label={t("nav.catalog")}>
      <Suspense fallback={null}><UrlState onChange={setF} /></Suspense>
      <div className={s.bar}>
        <div className={s.views} role="tablist" aria-label={t("nav.catalog")}>
          {VIEWS.map((v) => (
            <button key={v} type="button" role="tab" aria-selected={f.view === v} className={cx(s.view, f.view === v && s.viewOn)}
              onClick={() => { if (v !== f.view) go({ ...EMPTY_STATE, view: v, sort: f.sort }, "push"); toTop(); }}>
              {label(v)}
            </button>
          ))}
        </div>
      </div>

      <div className={s.inner}>
        {f.view === "collection" && collections.length > 1 && (
          <div className={s.collections} role="group" aria-label={t("nav.collections")}>
            <button type="button" aria-pressed={!f.collection} onClick={() => set({ collection: null })}>{t("common.all")}</button>
            {collections.map((c) => (
              <button key={c.id} type="button" aria-pressed={f.collection === c.slug} onClick={() => set({ collection: f.collection === c.slug ? null : c.slug })}>{loc(c, "name", lang)}</button>
            ))}
          </div>
        )}
        <div className={s.tools}>
          <StoreFilters state={f} set={set} categories={categories} sizes={facets.sizes} prices={facets.prices} showBrand={f.view !== "tyn" && f.view !== "proathletic"} count={found.length} active={activeFilterCount(f)} clear={clear} />
          <p className={s.count} aria-live="polite">{t("common.products", { n: found.length })}</p>
          <label className={s.sort}>
            <span>{t("filter.sortBy")}</span>
            <select value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
            </select>
          </label>
        </div>
        {chips.length > 0 && (
          <ul className={s.chips}>
            {chips.map((c) => <li key={c.key}><button type="button" onClick={() => set(c.off)} aria-label={`${t("common.remove")}: ${c.text}`}>{c.text} <span aria-hidden>×</span></button></li>)}
            <li><button type="button" className={s.clear} onClick={clear}>{t("filter.clear")}</button></li>
          </ul>
        )}
        {error && <p className={s.error} role="status">{t("shop.liveError", { error })}</p>}

        {shown.length > 0 ? (
          <div className={s.grid} onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }} onTouchEnd={swipe}>{shown.map((p, i) => <StoreCard key={p.id} product={p} priority={i < 6} />)}</div>
        ) : (
          <div className={s.empty}>
            <p>{t("shop.emptyTitle")}</p>
            {activeFilterCount(f) > 0 && <button type="button" onClick={clear}>{t("shop.clearFilters")}</button>}
          </div>
        )}

        {pages > 1 && (
          <nav className={s.pages} aria-label={t("store.pages")}>
            <button type="button" onClick={() => turn(page - 1)} disabled={page === 1} aria-label={t("common.prev")}>←</button>
            <span aria-current="page" aria-label={t("store.page", { n: page })}>{page} / {pages}</span>
            <button type="button" onClick={() => turn(page + 1)} disabled={page === pages} aria-label={t("common.next")}>→</button>
          </nav>
        )}
      </div>
    </section>
  );
}
