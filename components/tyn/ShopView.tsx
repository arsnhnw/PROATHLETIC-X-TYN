"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { FilterPanel, useShopState } from "@/components/shared/ShopFilters";
import { cx } from "@/components/shared/types";
import { activeFilterCount, EMPTY_FILTERS, SORT_OPTIONS, type Preset, type SortKey } from "@/lib/catalog-logic";
import { getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Catalog, Category, Collection } from "@/lib/types";
import { OrnamentBand, OrnamentDivider, QoshqarMuiz } from "./Ornaments";
import { TynProductCard } from "./ProductCard";
import s from "@/styles/tyn/shop.module.css";

/** titleKey / introKey / crumb labels are i18n keys; `entity` (category or collection) supplies translated DB text. */
interface Props {
  catalog: Catalog;
  preset?: Preset;
  titleKey?: string;
  introKey?: string;
  kazakh?: string;
  entity?: Category | Collection;
  category?: string;
  collection?: string;
  crumbs?: { href: string; label: string }[];
}

export function TynShopView({ catalog: c0, preset = "all", titleKey, introKey, kazakh, entity, category, collection, crumbs = [] }: Props) {
  const { data: catalog, loading, error } = useLive(c0, () => getCatalog("tyn"));
  const { t, lang } = useI18n();
  const live = entity ? (collection ? catalog.collections : catalog.categories).find((x) => x.slug === entity.slug) ?? entity : undefined;
  const title = live ? loc(live, "name", lang) : t(titleKey ?? "nav.allProducts");
  const intro = live ? loc(live, "description", lang) : introKey ? t(introKey) : null;
  const kz = live && "subtitle" in live ? loc(live as Collection, "subtitle", lang) : kazakh;
  const image = live && "image_url" in live && collection ? live.image_url : null;
  const { filters, setFilters, products, facets, total } = useShopState(catalog.products, preset, { category, collection });
  const [open, setOpen] = useState(false);
  const active = activeFilterCount(filters);
  const quickCats = catalog.categories.filter((c) => catalog.products.some((p) => p.category === c.slug));

  return (
    <div className={s.page}>
      <header className={cx(s.hero, image && s.heroWithImage)}>
        <div className={cx("tyn-container", s.heroInner)}>
          <div className={s.heroText}>
            <nav className={s.crumbs} aria-label={t("common.breadcrumb")}>
              <Link href="/tyn/">TYN</Link>
              {crumbs.map((c) => (
                <span key={c.href}> / <Link href={c.href}>{t(c.label)}</Link></span>
              ))}
              <span aria-current="page"> / {title}</span>
            </nav>
            {kz && <p className={s.kz}>{kz}</p>}
            <h1 className={cx("tyn-display", s.title)}>{title}</h1>
            {intro && <p className={s.intro}>{intro}</p>}
          </div>
          {image && (
            <div className={s.heroMedia}>
              <Img src={image} alt={title} priority />
              <QoshqarMuiz className={s.heroMark} />
            </div>
          )}
        </div>
        <OrnamentBand className={s.band} height={16} />
      </header>

      <div className={cx("tyn-container", s.toolbar)}>
        {!category && !collection && quickCats.length > 1 ? (
          <div className={s.chips}>
            <button type="button" className={cx(s.chip, filters.categories.length === 0 && s.chipOn)} onClick={() => setFilters({ ...filters, categories: [] })}>{t("common.all")}</button>
            {quickCats.map((c) => (
              <button key={c.id} type="button" className={cx(s.chip, filters.categories.length === 1 && filters.categories[0] === c.slug && s.chipOn)} onClick={() => setFilters({ ...filters, categories: [c.slug] })}>
                {loc(c, "name", lang)}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <div className={s.tools}>
          <span className={s.count} aria-live="polite">{t("shop.count", { n: products.length, total })}</span>
          <label className={s.sort}>
            <span className="sr-only">{t("filter.sortBy")}</span>
            <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value as SortKey })}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
            </select>
          </label>
          <button type="button" className={s.filterBtn} onClick={() => setOpen(true)} aria-expanded={open}>
            {t("filter.button")}{active > 0 && <span>{active}</span>}
          </button>
        </div>
      </div>

      {error && <p className={cx("tyn-container", s.error)}>{t("shop.liveError", { error })}</p>}

      <div className={cx("tyn-container", s.gridWrap, loading && s.loading)}>
        {products.length === 0 ? (
          <div className={s.empty}>
            <OrnamentDivider className={s.emptyDivider} />
            <h2>{t("shop.emptyTitle")}</h2>
            <p>{t("shop.emptyText")}</p>
            <button type="button" className="tyn-btn" onClick={() => setFilters({ ...EMPTY_FILTERS, sort: filters.sort })}>{t("shop.clearFilters")}</button>
          </div>
        ) : (
          <div className={s.grid}>
            {products.map((p, i) => <TynProductCard key={p.id} product={p} priority={i < 4} />)}
          </div>
        )}
      </div>

      <FilterPanel
        styles={s}
        open={open}
        onClose={() => setOpen(false)}
        filters={filters}
        setFilters={setFilters}
        facets={facets}
        categories={catalog.categories}
        collections={catalog.collections}
        showCategories={!category}
        showCollections={!collection}
        resultCount={products.length}
      />
    </div>
  );
}

export const TYN_SORTS = SORT_OPTIONS;
