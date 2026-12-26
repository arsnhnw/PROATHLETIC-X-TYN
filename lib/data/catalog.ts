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
import type { Banner, Brand, Catalog, Category, Collection, Partner, Product, SiteSettings, StoreSettings } from "@/lib/types";

type SeedFile = {
  categories: Category[];
  collections: Collection[];
  products: Product[];
  banners: Banner[];
  settings: StoreSettings[];
  partners: Partner[];
  site: SiteSettings;
};
const SEED = seed as unknown as SeedFile;

/** `*` (not a column list) so the storefront also runs on a database without the newest migration. */
export const PRODUCT_SELECT = `
  *,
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
    // before migration 008 there is no such column: use the same rule the migration starts with
    in_collection: r.in_collection === undefined ? !!(r.is_new || r.is_limited) : !!r.in_collection,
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

/** Both brands in one catalogue, without the long texts only the product page needs. */
export async function getStore(): Promise<Catalog> {
  const [a, b] = await Promise.all([getCatalog("tyn"), getCatalog("proathletic")]);
  const slim = (p: Product): Product => ({
    ...p,
    description: null,
    details: [],
    specs: {},
    translations: Object.fromEntries(Object.entries(p.translations ?? {}).map(([l, v]) => [l, v?.name ? { name: v.name } : {}])),
  });
  return {
    products: [...a.products, ...b.products].map(slim),
    categories: [...a.categories, ...b.categories],
    collections: [...a.collections, ...b.collections],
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

/** All active partners. Never throws: a missing table or a network error simply hides the section. */
export async function getAllPartners(): Promise<Partner[]> {
  const sb = getSupabase();
  if (!sb) return (SEED.partners ?? []).filter((p) => p.is_active).sort((a, b) => a.position - b.position);
  const { data, error } = await sb.from("partners").select("*").eq("is_active", true).order("position").order("created_at");
  if (error) return [];
  return data as Partner[];
}

/** Settings of the whole store. */
export async function getSite(): Promise<SiteSettings> {
  const sb = getSupabase();
  if (!sb) return SEED.site;
  const { data, error } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
  if (data) return data as SiteSettings;
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw error;
  // Migration 008 is not applied yet: use the brand settings and hero film the store had before.
  const [st, bn] = await Promise.all([
    sb.from("store_settings").select("*").order("brand", { ascending: false }),
    sb.from("banners").select("*").eq("placement", "hero").eq("is_active", true).order("brand").order("position"),
  ]);
  const settings = (st.data ?? []) as StoreSettings[];
  const film = ((bn.data ?? []) as Banner[]).find((x) => x.video_url);
  const main = settings[0];
  return {
    hero_video_url: film?.video_url ?? null,
    hero_mobile_video_url: film?.mobile_video_url ?? null,
    hero_poster_url: film?.image_url ?? null,
    whatsapp_number: settings.find((x) => x.whatsapp_number)?.whatsapp_number ?? null,
    contact_email: main?.contact_email ?? null,
    phone: main?.phone ?? null,
    address: main?.address ?? null,
    instagram: main?.instagram ?? null,
    tiktok: null,
    youtube: null,
    legacy: true,
  };
}

/** Delivery rules of one brand (used by checkout and place_order). */
export async function getStoreSettings(brand: Brand): Promise<StoreSettings> {
  const sb = getSupabase();
  if (!sb) return seedSettings(brand);
  const { data } = await sb.from("store_settings").select("*").eq("brand", brand).maybeSingle();
  const row = { ...seedSettings(brand), ...((data as StoreSettings | null) ?? {}) };
  return { ...row, shipping_flat: Number(row.shipping_flat), free_shipping_threshold: Number(row.free_shipping_threshold), tax_rate: Number(row.tax_rate) };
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
  // names in every language, so "футболка", "худи" and "tee" all work
  const label = (list: (Category | Collection)[], brand: Brand, slugs: string[]) =>
    list.filter((x) => x.brand === brand && slugs.includes(x.slug)).map((x) => `${x.name} ${Object.values(x.translations ?? {}).map((v) => v?.name ?? "").join(" ")}`).join(" ");
  const cats = [...a.categories, ...b.categories];
  const cols = [...a.collections, ...b.collections];
  const score = (p: Product) => {
    const tr = Object.values(p.translations ?? {}).map((v) => `${v?.name ?? ""} ${v?.short_description ?? ""}`).join(" ");
    const hay = `${p.name} ${tr} ${p.short_description ?? ""} ${label(cats, p.brand, [p.category ?? ""])} ${label(cols, p.brand, p.collections)} ${p.variants.map((v) => `${v.color} ${v.sku}`).join(" ")} ${p.brand}`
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
