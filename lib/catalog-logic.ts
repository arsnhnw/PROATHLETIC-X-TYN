"use client";

import { useCallback, useMemo, useState } from "react";
import { effectivePrice, imagesForColor, isOnSale, sortSizes, uniqueColors, uniqueSizes } from "@/lib/format";
import type { Product, Variant } from "@/lib/types";

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "name";
/** `label` is an i18n key. */
export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "sort.featured" },
  { value: "newest", label: "sort.newest" },
  { value: "price-asc", label: "sort.priceAsc" },
  { value: "price-desc", label: "sort.priceDesc" },
  { value: "name", label: "sort.name" },
];

export type Preset = "all" | "new" | "bestsellers" | "sale" | "featured";

export interface FilterState {
  categories: string[];
  collections: string[];
  colors: string[];
  sizes: string[];
  maxPrice: number | null;
  onlySale: boolean;
  inStock: boolean;
  sort: SortKey;
}

export const EMPTY_FILTERS: FilterState = { categories: [], collections: [], colors: [], sizes: [], maxPrice: null, onlySale: false, inStock: false, sort: "featured" };

export function applyPreset(products: Product[], preset: Preset): Product[] {
  switch (preset) {
    case "new":
      return products.filter((p) => p.is_new);
    case "bestsellers":
      return products.filter((p) => p.is_bestseller);
    case "sale":
      return products.filter(isOnSale);
    case "featured":
      return products.filter((p) => p.is_featured);
    default:
      return products;
  }
}

export function filterProducts(products: Product[], f: FilterState): Product[] {
  const out = products.filter((p) => {
    if (f.categories.length && !f.categories.includes(p.category ?? "")) return false;
    if (f.collections.length && !p.collections.some((c) => f.collections.includes(c))) return false;
    if (f.onlySale && !isOnSale(p)) return false;
    if (f.maxPrice != null && effectivePrice(p) > f.maxPrice) return false;
    const vs = p.variants.filter((v) => v.is_active);
    if (f.colors.length && !vs.some((v) => f.colors.includes(v.color))) return false;
    if (f.sizes.length && !vs.some((v) => f.sizes.includes(v.size) && (!f.inStock || v.stock > 0))) return false;
    if (f.inStock && !vs.some((v) => v.stock > 0)) return false;
    return true;
  });
  switch (f.sort) {
    case "newest":
      return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case "price-asc":
      return out.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    case "price-desc":
      return out.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    case "name":
      return out.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return out.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.position - b.position);
  }
}

export function facetOptions(products: Product[]) {
  const colors = new Map<string, string | null>();
  const sizes = new Set<string>();
  let max = 0;
  for (const p of products) {
    for (const c of uniqueColors(p)) if (!colors.has(c.name)) colors.set(c.name, c.hex);
    for (const s of uniqueSizes(p)) sizes.add(s);
    max = Math.max(max, effectivePrice(p));
  }
  return {
    colors: [...colors.entries()].map(([name, hex]) => ({ name, hex })),
    sizes: sortSizes([...sizes]),
    maxPrice: Math.ceil(max / 1000) * 1000,
  };
}

export function readFilters(sp: URLSearchParams | null): FilterState {
  if (!sp) return EMPTY_FILTERS;
  const list = (k: string) => (sp.get(k) ? (sp.get(k) as string).split(",").filter(Boolean) : []);
  const sort = (sp.get("sort") as SortKey) || "featured";
  return {
    categories: list("category"),
    collections: list("collection"),
    colors: list("color"),
    sizes: list("size"),
    maxPrice: sp.get("max") ? Number(sp.get("max")) : null,
    onlySale: sp.get("sale") === "1",
    inStock: sp.get("instock") === "1",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : "featured",
  };
}

export function writeFilters(f: FilterState): string {
  const sp = new URLSearchParams();
  if (f.categories.length) sp.set("category", f.categories.join(","));
  if (f.collections.length) sp.set("collection", f.collections.join(","));
  if (f.colors.length) sp.set("color", f.colors.join(","));
  if (f.sizes.length) sp.set("size", f.sizes.join(","));
  if (f.maxPrice != null) sp.set("max", String(f.maxPrice));
  if (f.onlySale) sp.set("sale", "1");
  if (f.inStock) sp.set("instock", "1");
  if (f.sort !== "featured") sp.set("sort", f.sort);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function activeFilterCount(f: FilterState): number {
  return f.categories.length + f.collections.length + f.colors.length + f.sizes.length + (f.maxPrice != null ? 1 : 0) + (f.onlySale ? 1 : 0) + (f.inStock ? 1 : 0);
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
