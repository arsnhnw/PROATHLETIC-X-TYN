"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { FilterPanel, useShopState } from "@/components/shared/ShopFilters";
import { cx } from "@/components/shared/types";
import { activeFilterCount, EMPTY_FILTERS, SORT_OPTIONS, toggle, type Preset, type SortKey } from "@/lib/catalog-logic";
import { getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Catalog, Category, Collection } from "@/lib/types";
import { PaProductCard } from "./ProductCard";
import s from "@/styles/proathletic/shop.module.css";

/** titleKey / labelKey / introKey are i18n keys; `entity` supplies translated DB text. */
interface Props {
  catalog: Catalog;
  preset?: Preset;
  titleKey?: string;
  labelKey?: string;
  introKey?: string;
  entity?: Category | Collection;
  category?: string;
  collection?: string;
  hot?: boolean;
}

export function PaShopView({ catalog: c0, preset = "all", titleKey, labelKey = "nav.shop", introKey, entity, category, collection, hot }: Props) {
  const { data: catalog, loading, error } = useLive(c0, () => getCatalog("proathletic"));
  const { t, lang } = useI18n();
  const live = entity ? (collection ? catalog.collections : catalog.categories).find((x) => x.slug === entity.slug) ?? entity : undefined;
  const title = live ? loc(live, "name", lang) : t(titleKey ?? "nav.allProducts");
  const intro = live ? loc(live, "description", lang) : introKey ? t(introKey) : null;
  const label = live && collection ? loc(live as Collection, "subtitle", lang) || t("filter.collection") : t(labelKey);
  const image = live && collection ? live.image_url : null;
  const { filters, setFilters, products, facets, total } = useShopState(catalog.products, preset, { category, collection });
  const [open, setOpen] = useState(false);
  const active = activeFilterCount(filters);
  const scope = collection ? catalog.products.filter((p) => p.collections.includes(collection)) : catalog.products;
  const cats = catalog.categories.filter((c) => scope.some((p) => p.category === c.slug));

  return (
    <div className={s.page}>
      <header className={cx(s.hero, hot && s.heroHot, image && s.heroImage)}>
        {image && <Img src={image} alt="" className={s.heroBg} priority />}
        <div className={cx("pa-container", s.heroInner)}>
          <nav className={s.crumbs} aria-label={t("common.breadcrumb")}>
            <Link href="/proathletic/">{t("common.home")}</Link> / <span>{label}</span>
          </nav>
          <div className={s.heroRow}>
            <h1 className={cx("pa-display", s.title)}>{title}</h1>
            <span className={s.total}>[{total}]</span>
          </div>
          {intro && <p className={s.intro}>{intro}</p>}
        </div>
      </header>

      <div className={s.bar}>
        <div className={cx("pa-container", s.barInner)}>
          {!category && cats.length > 1 ? (
            <div className={s.chips}>
              <button type="button" className={cx(s.chip, filters.categories.length === 0 && s.chipOn)} onClick={() => setFilters({ ...filters, categories: [] })}>{t("common.all")}</button>
              {cats.map((c) => (
                <button key={c.id} type="button" className={cx(s.chip, filters.categories.includes(c.slug) && s.chipOn)} onClick={() => setFilters({ ...filters, categories: toggle(filters.categories, c.slug) })}>{loc(c, "name", lang)}</button>
              ))}
            </div>
          ) : <span />}
          <div className={s.tools}>
            <select aria-label={t("filter.sortBy")} value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortKey })} className={s.sort}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
            </select>
            <button type="button" className={s.filterBtn} onClick={() => setOpen(true)}>
              <svg viewBox="0 0 20 20" aria-hidden><path d="M3 5h14M6 10h8M8 15h4" /></svg>
              {t("filter.button")}{active > 0 && <b>{active}</b>}
            </button>
          </div>
        </div>
      </div>

      {error && <p className={cx("pa-container", s.error)}>{t("shop.liveError", { error })}</p>}

      <div className={cx("pa-container", s.results, loading && s.loading)}>
        <p className={s.count} aria-live="polite">{t("shop.count", { n: products.length, total })}</p>
        {products.length === 0 ? (
          <div className={s.empty}>
            <p className="pa-display">{t("pa.shop.noMatch")}</p>
            <p>{t("pa.shop.noMatchText")}</p>
            <button type="button" className="pa-btn" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>{t("shop.clearFilters")}</button>
          </div>
        ) : (
          <div className={s.grid}>
            {products.map((p, i) => <PaProductCard key={p.id} product={p} categories={catalog.categories} priority={i < 4} />)}
          </div>
        )}
      </div>

      <FilterPanel styles={s} open={open} onClose={() => setOpen(false)} filters={filters} setFilters={setFilters} facets={facets} categories={catalog.categories} collections={catalog.collections} showCategories={!category} showCollections={!collection} resultCount={products.length} />
    </div>
  );
}
