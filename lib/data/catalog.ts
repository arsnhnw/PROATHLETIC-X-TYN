/**
 * Storefront data access.
 *
 * Production: everything is read from Supabase (published rows only — RLS
 * hides drafts from anonymous visitors).
 * Demo mode (no Supabase env): falls back to data/seed-catalog.json, which is
 * clearly labelled SEED DATA in the UI.
 */
import seed from "@/data/seed-catalog.json";
import { getSupabase } from "@/lib/supabase/client";
import type { Banner, Brand, BrandContent, Catalog, Category, Collection, Partner, Product, StoreSettings } from "@/lib/types";

type SeedFile = {
  categories: Category[];
  collections: Collection[];
  products: Product[];
  banners: Banner[];
  settings: StoreSettings[];
  partners: Partner[];
};
const SEED = seed as unknown as SeedFile;

export const PRODUCT_SELECT = `
  id, brand, slug, name, short_description, description, details, specs, price, sale_price, currency,
  is_featured, is_bestseller, is_new, is_limited, is_published, position, created_at, translations,
  category:categories(slug),
  product_images(id, url, alt, color, position, storage_path),
  product_variants(id, sku, color, color_hex, size, price_override, position, is_active, inventory(quantity)),
  collection_products(collections(slug))
`;

type Row = Record<string, unknown>;

export function mapProduct(r: Row): Product {
  const variants = ((r.product_variants as Row[]) || []).map((v) => {
    const inv = v.inventory as { quantity: number } | { quantity: number }[] | null;
    const qty = Array.isArray(inv) ? inv[0]?.quantity ?? 0 : inv?.quantity ?? 0;
    return {
      id: v.id as string,
      sku: v.sku as string,
      color: (v.color as string) || "Default",
      color_hex: (v.color_hex as string) || null,
      size: (v.size as string) || "ONE SIZE",
      stock: qty,
      price_override: v.price_override == null ? null : Number(v.price_override),
      position: (v.position as number) ?? 0,
      is_active: v.is_active !== false,
    };
  });
  variants.sort((a, b) => a.position - b.position);
  const cat = r.category as { slug: string } | null;
  return {
    id: r.id as string,
    brand: r.brand as Brand,
    slug: r.slug as string,
    name: r.name as string,
    category: cat?.slug ?? null,
    collections: ((r.collection_products as Row[]) || []).map((c) => (c.collections as { slug: string } | null)?.slug).filter(Boolean) as string[],
    short_description: (r.short_description as string) ?? null,
    description: (r.description as string) ?? null,
    details: (r.details as string[]) || [],
    specs: (r.specs as Record<string, string>) || {},
    price: Number(r.price),
    sale_price: r.sale_price == null ? null : Number(r.sale_price),
    currency: (r.currency as string) || "KZT",
    is_featured: !!r.is_featured,
    is_bestseller: !!r.is_bestseller,
    is_new: !!r.is_new,
    is_limited: !!r.is_limited,
    is_published: !!r.is_published,
    position: (r.position as number) ?? 0,
    created_at: r.created_at as string,
    translations: (r.translations as Product["translations"]) ?? {},
    images: (((r.product_images as Row[]) || []) as unknown as Product["images"]).sort((a, b) => a.position - b.position),
    variants,
  };
}

function sortProducts(list: Product[]) {
  return [...list].sort((a, b) => a.position - b.position || b.created_at.localeCompare(a.created_at));
}

export async function getCatalog(brand: Brand): Promise<Catalog> {
  const sb = getSupabase();
  if (!sb) {
    return {
      products: sortProducts(SEED.products.filter((p) => p.brand === brand && p.is_published)),
      categories: SEED.categories.filter((c) => c.brand === brand).sort((a, b) => a.position - b.position),
      collections: SEED.collections.filter((c) => c.brand === brand).sort((a, b) => a.position - b.position),
    };
  }
  const [p, c, col] = await Promise.all([
    sb.from("products").select(PRODUCT_SELECT).eq("brand", brand).eq("is_published", true).order("position"),
    sb.from("categories").select("*").eq("brand", brand).eq("is_visible", true).order("position"),
    sb.from("collections").select("*").eq("brand", brand).eq("is_visible", true).order("position"),
  ]);
  if (p.error) throw p.error;
  if (c.error) throw c.error;
  if (col.error) throw col.error;
  return {
    products: sortProducts((p.data as Row[]).map(mapProduct)),
    categories: c.data as Category[],
    collections: col.data as Collection[],
  };
}

export async function getProduct(brand: Brand, slug: string): Promise<Product | null> {
  const sb = getSupabase();
  if (!sb) return SEED.products.find((p) => p.brand === brand && p.slug === slug && p.is_published) ?? null;
  const { data, error } = await sb.from("products").select(PRODUCT_SELECT).eq("brand", brand).eq("slug", slug).eq("is_published", true).maybeSingle();
  if (error) throw error;
  return data ? mapProduct(data as Row) : null;
}

export async function getProductSlugs(brand: Brand): Promise<string[]> {
  const sb = getSupabase();
  if (!sb) return SEED.products.filter((p) => p.brand === brand).map((p) => p.slug);
  const { data, error } = await sb.from("products").select("slug").eq("brand", brand).eq("is_published", true);
  if (error) return SEED.products.filter((p) => p.brand === brand).map((p) => p.slug);
  return (data as { slug: string }[]).map((r) => r.slug);
}

export async function getCollectionSlugs(brand: Brand): Promise<string[]> {
  const sb = getSupabase();
  if (!sb) return SEED.collections.filter((c) => c.brand === brand).map((c) => c.slug);
  const { data, error } = await sb.from("collections").select("slug").eq("brand", brand).eq("is_visible", true);
  if (error) return SEED.collections.filter((c) => c.brand === brand).map((c) => c.slug);
  return (data as { slug: string }[]).map((r) => r.slug);
}

export async function getCategorySlugs(brand: Brand): Promise<string[]> {
  const sb = getSupabase();
  if (!sb) return SEED.categories.filter((c) => c.brand === brand).map((c) => c.slug);
  const { data, error } = await sb.from("categories").select("slug").eq("brand", brand).eq("is_visible", true);
  if (error) return SEED.categories.filter((c) => c.brand === brand).map((c) => c.slug);
  return (data as { slug: string }[]).map((r) => r.slug);
}

export function seedSettings(brand: Brand): StoreSettings {
  return SEED.settings.find((s) => s.brand === brand) as StoreSettings;
}

function seedPartners(brand: Brand): Partner[] {
  return (SEED.partners ?? []).filter((p) => p.is_active && p.brands.includes(brand)).sort((a, b) => a.position - b.position);
}

/**
 * Active partners for one storefront. Never throws: a missing table (migration
 * not applied yet) or a network error simply hides the section.
 */
export async function getPartners(brand: Brand): Promise<Partner[]> {
  const sb = getSupabase();
  if (!sb) return seedPartners(brand);
  const { data, error } = await sb.from("partners").select("*").eq("is_active", true).contains("brands", [brand]).order("position").order("created_at");
  if (error) return [];
  return data as Partner[];
}

export async function getBrandContent(brand: Brand): Promise<BrandContent> {
  const sb = getSupabase();
  if (!sb) {
    return {
      banners: SEED.banners.filter((b) => b.brand === brand && b.is_active).sort((a, b) => a.position - b.position),
      settings: seedSettings(brand),
      partners: seedPartners(brand),
    };
  }
  const now = new Date().toISOString();
  const [b, s, partners] = await Promise.all([
    sb.from("banners").select("*").eq("brand", brand).eq("is_active", true).order("position"),
    sb.from("store_settings").select("*").eq("brand", brand).maybeSingle(),
    getPartners(brand),
  ]);
  if (b.error) throw b.error;
  const settings = (s.data as StoreSettings | null) ?? seedSettings(brand);
  return {
    partners,
    banners: (b.data as (Banner & { starts_at: string | null; ends_at: string | null })[]).filter(
      (x) => (!x.starts_at || x.starts_at <= now) && (!x.ends_at || x.ends_at >= now),
    ),
    settings: {
      ...seedSettings(brand),
      ...settings,
      shipping_flat: Number(settings.shipping_flat),
      free_shipping_threshold: Number(settings.free_shipping_threshold),
      tax_rate: Number(settings.tax_rate),
      sections: { ...seedSettings(brand).sections, ...(settings.sections || {}) },
    },
  };
}

/** Fresh stock + prices for the cart (validates against the live inventory). */
export async function getVariantsLive(ids: string[]): Promise<Map<string, { stock: number; price: number; available: boolean }>> {
  const out = new Map<string, { stock: number; price: number; available: boolean }>();
  if (ids.length === 0) return out;
  const sb = getSupabase();
  if (!sb) {
    for (const p of SEED.products) {
      for (const v of p.variants) {
        if (ids.includes(v.id)) {
          const price = v.price_override ?? (p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price);
          out.set(v.id, { stock: v.stock, price, available: p.is_published && v.is_active });
        }
      }
    }
    return out;
  }
  const { data, error } = await sb
    .from("product_variants")
    .select("id, is_active, price_override, inventory(quantity), products!inner(price, sale_price, is_published)")
    .in("id", ids);
  if (error) throw error;
  for (const r of data as Row[]) {
    const prod = (Array.isArray(r.products) ? r.products[0] : r.products) as Row;
    const inv = r.inventory as { quantity: number } | { quantity: number }[] | null;
    const qty = Array.isArray(inv) ? inv[0]?.quantity ?? 0 : inv?.quantity ?? 0;
    const sale = prod.sale_price == null ? null : Number(prod.sale_price);
    const base = Number(prod.price);
    const price = r.price_override != null ? Number(r.price_override) : sale != null && sale < base ? sale : base;
    out.set(r.id as string, { stock: qty, price, available: !!prod.is_published && r.is_active !== false });
  }
  return out;
}

export async function searchAll(query: string): Promise<Product[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const [a, b] = await Promise.all([getCatalog("tyn"), getCatalog("proathletic")]);
  const terms = q.split(/\s+/).filter(Boolean);
  const score = (p: Product) => {
    const hay = `${p.name} ${p.short_description ?? ""} ${p.category ?? ""} ${p.collections.join(" ")} ${p.variants.map((v) => v.color).join(" ")} ${p.brand}`
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
    const name = p.name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    let s = 0;
    for (const t of terms) {
      const tt = t.normalize("NFD").replace(/[̀-ͯ]/g, "");
      if (!hay.includes(tt)) return 0;
      s += name.startsWith(tt) ? 5 : name.includes(tt) ? 3 : 1;
    }
    return s;
  };
  return [...a.products, ...b.products]
    .map((p) => [p, score(p)] as const)
    .filter(([, s]) => s > 0)
    .sort((x, y) => y[1] - x[1])
    .map(([p]) => p);
}

/** Returns an i18n key (`message`) or a raw server error (`raw`). */
export async function subscribeNewsletter(email: string, brand: Brand | null): Promise<{ ok: boolean; message: string; raw?: string }> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return { ok: false, message: "news.invalid" };
  const sb = getSupabase();
  if (!sb) return { ok: false, message: "news.demo" };
  const { error } = await sb.rpc("subscribe_newsletter", { p_email: clean, p_brand: brand });
  if (error) return { ok: false, message: "common.error", raw: error.message };
  return { ok: true, message: "news.ok" };
}

export const isDemoData = !getSupabase();
