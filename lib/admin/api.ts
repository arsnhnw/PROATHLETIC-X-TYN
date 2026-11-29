/**
 * Admin data access. Every call runs with the signed-in user's JWT; Postgres
 * Row Level Security (is_admin()) is what actually authorises the writes —
 * the UI checks are only for user experience.
 */
import { SUPABASE_BUCKET } from "@/lib/config";
import { mapProduct, PRODUCT_SELECT } from "@/lib/data/catalog";
import { requireSupabase } from "@/lib/supabase/client";
import type { Banner, Brand, Category, Collection, Order, OrderStatus, Partner, PaymentStatus, Product, StoreSettings } from "@/lib/types";

const sb = () => requireSupabase();
function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- auth ----------
export async function signIn(email: string, password: string) {
  const { error } = await sb().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}
export async function sendMagicLink(email: string, redirectTo: string) {
  const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } });
  if (error) throw new Error(error.message);
}
export async function signOut() {
  await sb().auth.signOut();
}
export async function currentAdmin(): Promise<{ email: string; isAdmin: boolean } | null> {
  const { data } = await sb().auth.getSession();
  if (!data.session) return null;
  const { data: ok, error } = await sb().rpc("is_admin");
  if (error) throw new Error(error.message);
  return { email: data.session.user.email ?? "", isAdmin: !!ok };
}

// ---------- dashboard ----------
export interface DashboardStats {
  orders_total: number;
  orders_period: number;
  revenue_total: number;
  revenue_period: number;
  revenue_paid: number;
  products_total: number;
  products_published: number;
  low_stock: number;
  status_counts: Record<string, number>;
  brand_revenue: Record<string, number>;
  daily: { day: string; revenue: number; orders: number }[];
  subscribers: number;
  unread_messages: number;
}
export async function getDashboard(days = 30): Promise<DashboardStats> {
  return check(await sb().rpc("admin_dashboard", { p_days: days })) as DashboardStats;
}

// ---------- products ----------
export async function listProducts(): Promise<Product[]> {
  const rows = check(await sb().from("products").select(PRODUCT_SELECT).order("brand").order("position").order("created_at", { ascending: false }));
  return (rows as Record<string, unknown>[]).map(mapProduct);
}
export async function getProductById(id: string): Promise<(Product & { category_id: string | null; collection_ids: string[]; seo_title: string | null; seo_description: string | null }) | null> {
  const row = check(await sb().from("products").select(`${PRODUCT_SELECT}, category_id, seo_title, seo_description, col_links:collection_products(collection_id)`).eq("id", id).maybeSingle()) as Record<string, unknown> | null;
  if (!row) return null;
  return {
    ...mapProduct(row),
    category_id: (row.category_id as string) ?? null,
    seo_title: (row.seo_title as string) ?? null,
    seo_description: (row.seo_description as string) ?? null,
    collection_ids: ((row.col_links as { collection_id?: string }[]) || []).map((c) => c.collection_id).filter(Boolean) as string[],
  };
}
export interface ProductPayload {
  id?: string;
  brand: Brand;
  slug: string;
  name: string;
  category_id: string | null;
  short_description: string;
  description: string;
  details: string[];
  specs: Record<string, string>;
  price: number;
  sale_price: number | null;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  is_limited: boolean;
  is_published: boolean;
  position: number;
  seo_title: string;
  seo_description: string;
  collection_ids: string[];
  translations: import("@/lib/types").Translations;
  images: { id?: string; url: string; storage_path?: string | null; alt: string; color: string | null; position: number }[];
  variants: { id?: string; sku: string; color: string; color_hex: string | null; size: string; price_override: number | null; position: number; is_active: boolean; stock: number }[];
}
export async function saveProduct(p: ProductPayload): Promise<string> {
  return check(await sb().rpc("admin_save_product", { p })) as string;
}
export async function setProductFlags(id: string, patch: Partial<Pick<Product, "is_published" | "is_featured" | "is_bestseller" | "is_new">>) {
  check(await sb().from("products").update(patch).eq("id", id).select("id"));
}
export async function deleteProduct(id: string) {
  const imgs = check(await sb().from("product_images").select("storage_path").eq("product_id", id)) as { storage_path: string | null }[];
  check(await sb().from("products").delete().eq("id", id).select("id"));
  const paths = imgs.map((i) => i.storage_path).filter(Boolean) as string[];
  if (paths.length) await sb().storage.from(SUPABASE_BUCKET).remove(paths);
}

// ---------- inventory ----------
export async function setStock(variantId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 0) throw new Error("Stock must be a whole number ≥ 0");
  check(await sb().from("inventory").upsert({ variant_id: variantId, quantity }).select("variant_id"));
}
export async function setLowStockThreshold(variantId: string, threshold: number) {
  check(await sb().from("inventory").update({ low_stock_threshold: threshold }).eq("variant_id", variantId).select("variant_id"));
}

// ---------- categories & collections ----------
export async function listCategories(): Promise<Category[]> {
  return check(await sb().from("categories").select("*").order("brand").order("position")) as Category[];
}
export async function saveCategory(c: Partial<Category> & { brand: Brand; slug: string; name: string }) {
  const { id, ...rest } = c;
  if (id) check(await sb().from("categories").update(rest).eq("id", id).select("id"));
  else check(await sb().from("categories").insert(rest).select("id"));
}
export async function deleteCategory(id: string) {
  check(await sb().from("categories").delete().eq("id", id).select("id"));
}
export async function listCollections(): Promise<(Collection & { product_count: number })[]> {
  const rows = check(await sb().from("collections").select("*, collection_products(product_id)").order("brand").order("position")) as (Collection & { collection_products: { product_id: string }[] })[];
  return rows.map(({ collection_products, ...c }) => ({ ...c, product_count: collection_products?.length ?? 0 }));
}
export async function saveCollection(c: Partial<Collection> & { brand: Brand; slug: string; name: string; image_path?: string | null }): Promise<string> {
  const { id, ...rest } = c as Partial<Collection> & { product_count?: number };
  delete (rest as { product_count?: number }).product_count;
  if (id) {
    check(await sb().from("collections").update(rest).eq("id", id).select("id"));
    return id;
  }
  const row = check(await sb().from("collections").insert(rest).select("id").single()) as { id: string };
  return row.id;
}
export async function deleteCollection(id: string) {
  check(await sb().from("collections").delete().eq("id", id).select("id"));
}
export async function getCollectionProductIds(collectionId: string): Promise<string[]> {
  const rows = check(await sb().from("collection_products").select("product_id, position").eq("collection_id", collectionId).order("position")) as { product_id: string }[];
  return rows.map((r) => r.product_id);
}
export async function setCollectionProducts(collectionId: string, productIds: string[]) {
  check(await sb().from("collection_products").delete().eq("collection_id", collectionId).select("product_id"));
  if (productIds.length) check(await sb().from("collection_products").insert(productIds.map((product_id, position) => ({ collection_id: collectionId, product_id, position }))).select("product_id"));
}
export async function reorder(table: "collections" | "categories" | "banners" | "partners", ids: string[]) {
  await Promise.all(ids.map((id, position) => sb().from(table).update({ position }).eq("id", id)));
}

// ---------- banners / homepage ----------
export async function listBanners(): Promise<Banner[]> {
  return check(await sb().from("banners").select("*").order("brand").order("placement").order("position")) as Banner[];
}
export async function saveBanner(b: Partial<Banner> & { brand: Brand; placement: Banner["placement"]; title: string; image_path?: string | null; video_path?: string | null; mobile_video_path?: string | null }) {
  const { id, ...rest } = b;
  if (id) check(await sb().from("banners").update(rest).eq("id", id).select("id"));
  else check(await sb().from("banners").insert(rest).select("id"));
}
export async function deleteBanner(id: string) {
  check(await sb().from("banners").delete().eq("id", id).select("id"));
}

// ---------- partners ----------
export async function listPartners(): Promise<Partner[]> {
  return check(await sb().from("partners").select("*").order("position").order("created_at")) as Partner[];
}
export async function savePartner(p: Partial<Partner> & { name: string; brands: Brand[] }) {
  const { id, ...rest } = p;
  if (id) check(await sb().from("partners").update(rest).eq("id", id).select("id"));
  else check(await sb().from("partners").insert(rest).select("id"));
}
export async function deletePartner(p: Pick<Partner, "id" | "logo_path">) {
  check(await sb().from("partners").delete().eq("id", p.id).select("id"));
  if (p.logo_path) await sb().storage.from(SUPABASE_BUCKET).remove([p.logo_path]);
}

// ---------- settings ----------
export async function getSettings(): Promise<StoreSettings[]> {
  return check(await sb().from("store_settings").select("*").order("brand")) as StoreSettings[];
}
export async function saveSettings(s: StoreSettings) {
  check(await sb().from("store_settings").upsert(s).select("brand"));
}

// ---------- orders ----------
export async function listOrders(): Promise<Order[]> {
  return check(await sb().from("orders").select("*, order_items(brand, quantity)").order("created_at", { ascending: false }).limit(500)) as Order[];
}
export async function getOrder(id: string): Promise<Order | null> {
  return check(await sb().from("orders").select("*, order_items(*)").eq("id", id).maybeSingle()) as Order | null;
}
export async function updateOrder(id: string, patch: Partial<Pick<Order, "status" | "payment_status" | "tracking_number" | "tracking_carrier" | "tracking_url" | "admin_notes">>) {
  check(await sb().from("orders").update(patch).eq("id", id).select("id"));
}
export const ORDER_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"];
export const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "pending", "paid", "failed", "refunded"];

// ---------- customers & leads ----------
export interface CustomerRow { email: string; name: string; phone: string | null; orders: number; spent: number; last_order: string; is_subscriber: boolean }
export async function listCustomers(): Promise<CustomerRow[]> {
  return check(await sb().rpc("admin_customers")) as CustomerRow[];
}
export async function listSubscribers(): Promise<{ id: string; email: string; brand: Brand | null; created_at: string }[]> {
  return check(await sb().from("newsletter_subscribers").select("*").order("created_at", { ascending: false })) as { id: string; email: string; brand: Brand | null; created_at: string }[];
}
export async function deleteSubscriber(id: string) {
  check(await sb().from("newsletter_subscribers").delete().eq("id", id).select("id"));
}
export interface MessageRow { id: string; brand: Brand; name: string; email: string; subject: string | null; message: string; is_read: boolean; created_at: string }
export async function listMessages(): Promise<MessageRow[]> {
  return check(await sb().from("contact_messages").select("*").order("created_at", { ascending: false })) as MessageRow[];
}
export async function markMessage(id: string, is_read: boolean) {
  check(await sb().from("contact_messages").update({ is_read }).eq("id", id).select("id"));
}

// ---------- storage ----------
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml", "image/gif"];
export function validateImage(file: File): string | null {
  if (!TYPES.includes(file.type)) return `${file.name}: unsupported format (use JPG, PNG, WebP, AVIF, SVG or GIF).`;
  if (file.size > MAX_BYTES) return `${file.name}: larger than 10 MB.`;
  return null;
}
/** Videos: MP4 (H.264) plays everywhere; WebM is smaller but not on older iPhones. 50 MB is Supabase's default upload cap. */
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
const VIDEO_TYPES = ["video/mp4", "video/webm"];
export function validateVideo(file: File): string | null {
  if (!VIDEO_TYPES.includes(file.type)) return `${file.name}: unsupported format (use MP4 or WebM).`;
  if (file.size > VIDEO_MAX_BYTES) return `${file.name}: larger than 50 MB — export a shorter or more compressed cut.`;
  return null;
}
export async function uploadVideo(file: File, folder: string): Promise<{ url: string; path: string }> {
  const problem = validateVideo(file);
  if (problem) throw new Error(problem);
  return uploadFile(file, folder);
}
export async function uploadImage(file: File, folder: string): Promise<{ url: string; path: string }> {
  const problem = validateImage(file);
  if (problem) throw new Error(problem);
  return uploadFile(file, folder);
}
async function uploadFile(file: File, folder: string): Promise<{ url: string; path: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb().storage.from(SUPABASE_BUCKET).upload(path, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  const { data } = sb().storage.from(SUPABASE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}
export async function removeImage(path: string | null | undefined) {
  if (path) await sb().storage.from(SUPABASE_BUCKET).remove([path]);
}
