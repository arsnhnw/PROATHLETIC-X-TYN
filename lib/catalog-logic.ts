"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { effectivePrice, imagesForColor, isOnSale, sortSizes, uniqueColors, uniqueSizes } from "@/lib/format";
import type { Brand, Product, Variant } from "@/lib/types";

/** The switches above the catalogue. */
export const VIEWS = ["all", "collection", "bestsellers", "tyn", "proathletic"] as const;
export type View = (typeof VIEWS)[number];

/** `label` is an i18n key. */
export const SORT_OPTIONS = [
  { value: "featured", label: "sort.featured" },
  { value: "newest", label: "sort.newest" },
  { value: "price-asc", label: "sort.priceAsc" },
  { value: "price-desc", label: "sort.priceDesc" },
] as const;
export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export interface StoreState {
  view: View;
  brand: Brand | null;
  categories: string[];
  sizes: string[];
  maxPrice: number | null;
  /** One named collection (BELGI, FIGHT CAMP…). */
  collection: string | null;
  onlySale: boolean;
  sort: SortKey;
  page: number;
}

export const EMPTY_STATE: StoreState = { view: "all", brand: null, categories: [], sizes: [], maxPrice: null, collection: null, onlySale: false, sort: "featured", page: 1 };

/** One page of the catalogue fills one screen: 6 × 2 on a computer, 4 × 3 on a tablet, 2 × 2 on a phone. */
export const PAGE_SIZE = 12;
const PAGE_SIZE_PHONE = 4;

export function usePageSize(): number {
  const [size, setSize] = useState(PAGE_SIZE);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const pick = () => setSize(mq.matches ? PAGE_SIZE_PHONE : PAGE_SIZE);
    pick();
    mq.addEventListener("change", pick);
    return () => mq.removeEventListener("change", pick);
  }, []);
  return size;
}

export function productsInView(products: Product[], view: View): Product[] {
  switch (view) {
    case "collection":
      return products.filter((p) => p.in_collection);
    case "bestsellers":
      return products.filter((p) => p.is_bestseller);
    case "tyn":
    case "proathletic":
      return products.filter((p) => p.brand === view);
    default:
      return products;
  }
}

/** `skip` leaves one filter out, to work out which of its options still lead somewhere. */
export function filterProducts(products: Product[], f: StoreState, skip?: "categories" | "sizes" | "maxPrice" | "brand"): Product[] {
  return products.filter((p) => {
    if (skip !== "brand" && f.brand && p.brand !== f.brand) return false;
    if (skip !== "categories" && f.categories.length && !f.categories.includes(p.category ?? "")) return false;
    if (f.collection && !p.collections.includes(f.collection)) return false;
    if (f.onlySale && !isOnSale(p)) return false;
    if (skip !== "maxPrice" && f.maxPrice != null && effectivePrice(p) > f.maxPrice) return false;
    // a size counts only when it can actually be bought
    if (skip !== "sizes" && f.sizes.length && !p.variants.some((v) => v.is_active && v.stock > 0 && f.sizes.includes(v.size))) return false;
    return true;
  });
}

export function sortProducts(products: Product[], sort: SortKey): Product[] {
  const out = [...products];
  switch (sort) {
    case "newest":
      return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "price-asc":
      return out.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    case "price-desc":
      return out.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    default:
      return out.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.position - b.position);
  }
}

const PRICE_STEPS = [5000, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000, 150000, 200000];

/** What the filters can offer inside the current switch, given the other filters. */
export function facets(inView: Product[], f: StoreState) {
  const cats = new Set(filterProducts(inView, f, "categories").map((p) => p.category).filter(Boolean) as string[]);
  const sizes = new Set<string>();
  for (const p of filterProducts(inView, f, "sizes")) for (const v of p.variants) if (v.is_active && v.stock > 0) sizes.add(v.size);
  const prices = filterProducts(inView, f, "maxPrice").map((p) => effectivePrice(p));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return {
    // a chosen option always stays listed, so it can be switched off
    categories: new Set([...cats, ...f.categories]),
    sizes: sortSizes([...new Set([...sizes, ...f.sizes])]),
    prices: [...new Set([...PRICE_STEPS.filter((x) => x >= min && x < max), ...(f.maxPrice != null ? [f.maxPrice] : [])])].sort((a, b) => a - b),
  };
}

export function readState(sp: URLSearchParams): StoreState {
  const list = (k: string) => (sp.get(k) ?? "").split(",").filter(Boolean);
  const pick = <T extends string>(k: string, all: readonly T[], or: T): T => (all.includes(sp.get(k) as T) ? (sp.get(k) as T) : or);
  const view = pick("view", VIEWS, "all");
  const brand = sp.get("brand");
  const max = Number(sp.get("max"));
  const page = Math.floor(Number(sp.get("page")));
  return {
    view,
    brand: view !== "tyn" && view !== "proathletic" && (brand === "tyn" || brand === "proathletic") ? brand : null,
    categories: list("category"),
    sizes: list("size"),
    maxPrice: max > 0 ? max : null,
    collection: sp.get("collection") || null,
    onlySale: sp.get("sale") === "1",
    sort: pick("sort", SORT_OPTIONS.map((o) => o.value), "featured"),
    page: page > 1 ? page : 1,
  };
}

export function writeState(f: StoreState): string {
  const sp = new URLSearchParams();
  if (f.view !== "all") sp.set("view", f.view);
  if (f.brand) sp.set("brand", f.brand);
  if (f.categories.length) sp.set("category", f.categories.join(","));
  if (f.sizes.length) sp.set("size", f.sizes.join(","));
  if (f.maxPrice != null) sp.set("max", String(f.maxPrice));
  if (f.collection) sp.set("collection", f.collection);
  if (f.onlySale) sp.set("sale", "1");
  if (f.sort !== "featured") sp.set("sort", f.sort);
  if (f.page > 1) sp.set("page", String(f.page));
  return sp.toString().replace(/%2C/g, ",");
}

export function activeFilterCount(f: StoreState): number {
  return f.categories.length + f.sizes.length + (f.maxPrice != null ? 1 : 0) + (f.brand ? 1 : 0) + (f.onlySale ? 1 : 0) + (f.collection ? 1 : 0);
}

export function toggle(list: string[], v: string): string[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

/** Colour / size selection + stock logic for product pages and quick-add. */
export function useVariantSelection(product: Product) {
  const colors = useMemo(() => uniqueColors(product), [product]);
  const sizes = useMemo(() => uniqueSizes(product), [product]);
  const firstInStock = colors.find((c) => c.inStock) ?? colors[0];
  const [color, setColor] = useState<string | null>(firstInStock?.name ?? null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);

  const variantFor = useCallback(
    (c: string | null, s: string | null): Variant | undefined => product.variants.find((v) => v.is_active && v.color === c && v.size === s),
    [product],
  );
  const variant = variantFor(color, size);
  const sizeStock = useCallback((s: string) => variantFor(color, s)?.stock ?? 0, [variantFor, color]);
  const images = useMemo(() => imagesForColor(product, color), [product, color]);
  const price = effectivePrice(product, variant);

  // `key` is an i18n key, `n` its variable
  let stockLabel: { tone: "ok" | "low" | "out" | "none"; key: string; n?: number } = { tone: "none", key: "stock.select" };
  if (variant) {
    if (variant.stock <= 0) stockLabel = { tone: "out", key: "stock.out" };
    else if (variant.stock <= 3) stockLabel = { tone: "low", key: "stock.low", n: variant.stock };
    else stockLabel = { tone: "ok", key: "stock.ok" };
  }
  return { colors, sizes, color, setColor, size, setSize, variant, sizeStock, images, price, stockLabel };
}
