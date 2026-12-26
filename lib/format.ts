import type { Product, Variant } from "./types";

const SYMBOLS: Record<string, string> = { KZT: "₸", USD: "$", EUR: "€", RUB: "₽" };

export function formatMoney(value: number, currency = "KZT"): string {
  const n = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: currency === "KZT" ? 0 : 2 }).format(value).replace(/ /g, " ");
  const sym = SYMBOLS[currency];
  if (!sym) return `${n} ${currency}`;
  return currency === "KZT" || currency === "RUB" ? `${n} ${sym}` : `${sym}${n}`;
}

export function effectivePrice(p: Pick<Product, "price" | "sale_price">, v?: Pick<Variant, "price_override"> | null): number {
  if (v?.price_override != null) return v.price_override;
  return p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price;
}

export function isOnSale(p: Pick<Product, "price" | "sale_price">): boolean {
  return p.sale_price != null && p.sale_price < p.price;
}

export function discountPercent(p: Pick<Product, "price" | "sale_price">): number {
  if (!isOnSale(p)) return 0;
  return Math.round((1 - (p.sale_price as number) / p.price) * 100);
}

export function uniqueColors(p: Product): { name: string; hex: string | null; inStock: boolean }[] {
  const map = new Map<string, { name: string; hex: string | null; inStock: boolean }>();
  for (const v of p.variants) {
    if (!v.is_active) continue;
    const cur = map.get(v.color);
    if (cur) cur.inStock = cur.inStock || v.stock > 0;
    else map.set(v.color, { name: v.color, hex: v.color_hex, inStock: v.stock > 0 });
  }
  return [...map.values()];
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
export function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

export function uniqueSizes(p: Product): string[] {
  return sortSizes([...new Set(p.variants.filter((v) => v.is_active).map((v) => v.size))]);
}

export function totalStock(p: Product): number {
  return p.variants.reduce((n, v) => n + (v.is_active ? Math.max(0, v.stock) : 0), 0);
}

export function imagesForColor(p: Product, color?: string | null) {
  const sorted = [...p.images].sort((a, b) => a.position - b.position);
  if (!color) return sorted;
  const tagged = sorted.filter((i) => i.color === color);
  if (tagged.length === 0) return sorted;
  // colour-specific images first, then untagged shared images
  return [...tagged, ...sorted.filter((i) => !i.color)];
}

export function primaryImages(p: Product): { main: string | null; hover: string | null } {
  const first = imagesForColor(p, p.variants[0]?.color);
  return { main: first[0]?.url ?? null, hover: first[1]?.url ?? null };
}

const CYR: Record<string, string> = Object.fromEntries(
  "а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya ә:a ғ:g қ:q ң:n ө:o ұ:u ү:u һ:h і:i".split(" ").map((x) => x.split(":")),
);

/** Web address from a name; Russian and Kazakh letters are transliterated. */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[а-яёәғқңөұүһі]/g, (c) => CYR[c] ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatDate(iso: string, locale = "ru-RU"): string {
  return new Date(iso).toLocaleString(locale, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
