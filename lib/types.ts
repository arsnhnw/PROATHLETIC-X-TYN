export type Brand = "tyn" | "proathletic";

/** Per-language overrides of text fields: { ru: { name, description, … }, kk: { … } }. Base fields are English. */
export type Translations = Partial<Record<"ru" | "kk" | "en", Record<string, unknown>>>;
export const BRANDS: Brand[] = ["tyn", "proathletic"];

export interface ProductImage {
  id: string;
  url: string;
  alt: string | null;
  color: string | null;
  position: number;
  storage_path?: string | null;
}

export interface Variant {
  id: string;
  sku: string;
  color: string;
  color_hex: string | null;
  size: string;
  stock: number;
  price_override: number | null;
  position: number;
  is_active: boolean;
}

export interface Product {
  translations?: Translations | null;
  id: string;
  brand: Brand;
  slug: string;
  name: string;
  category: string | null;
  collections: string[];
  short_description: string | null;
  description: string | null;
  details: string[];
  specs: Record<string, string>;
  price: number;
  sale_price: number | null;
  currency: string;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  is_limited: boolean;
  /** Shown in the COLLECTION tab of the catalogue. */
  in_collection: boolean;
  is_published: boolean;
  position: number;
  created_at: string;
  images: ProductImage[];
  variants: Variant[];
}

export interface Category {
  translations?: Translations | null;
  id: string;
  brand: Brand;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  position: number;
  is_visible: boolean;
}

export interface Collection {
  translations?: Translations | null;
  id: string;
  brand: Brand;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  position: number;
  is_visible: boolean;
}

export type BannerPlacement = "hero" | "campaign" | "promo" | "story" | "video" | "partners";

export interface Banner {
  translations?: Translations | null;
  id: string;
  brand: Brand;
  placement: BannerPlacement;
  title: string;
  subtitle: string | null;
  cta_label: string | null;
  cta_href: string | null;
  secondary_label: string | null;
  secondary_href: string | null;
  /** Poster / fallback image. Always shown until (and if) the video plays. */
  image_url: string | null;
  mobile_image_url: string | null;
  /** Optional looping, muted video (MP4/WebM). `mobile_video_url` is used on narrow screens. */
  video_url?: string | null;
  mobile_video_url?: string | null;
  position: number;
  is_active: boolean;
}

export interface Partner {
  translations?: Translations | null;
  id: string;
  name: string;
  logo_url: string | null;
  logo_path?: string | null;
  website_url: string | null;
  description: string | null;
  /** Which storefronts show this partner. */
  brands: Brand[];
  position: number;
  is_active: boolean;
  /** Demo entry — labelled as a placeholder on the storefront, never presented as a real partnership. */
  is_placeholder: boolean;
}

export interface HomeSections {
  hero: boolean;
  marquee: boolean;
  collections: boolean;
  new_arrivals: boolean;
  campaign: boolean;
  bestsellers: boolean;
  story: boolean;
  promo: boolean;
  newsletter: boolean;
  video: boolean;
  partners: boolean;
}

export interface StoreSettings {
  translations?: Translations | null;
  brand: Brand;
  store_name: string;
  tagline: string | null;
  announcements: string[];
  contact_email: string | null;
  phone: string | null;
  address: string | null;
  instagram: string | null;
  currency: string;
  shipping_flat: number;
  free_shipping_threshold: number;
  tax_rate: number;
  tax_included: boolean;
  /** Business WhatsApp number for checkout: digits only, international format (e.g. 77001234567). */
  whatsapp_number?: string | null;
  sections: HomeSections;
}

/** Settings of the whole store (one row): main video, WhatsApp number, contacts, social links. */
export interface SiteSettings {
  hero_video_url: string | null;
  hero_video_path?: string | null;
  hero_mobile_video_url: string | null;
  hero_mobile_video_path?: string | null;
  hero_poster_url: string | null;
  hero_poster_path?: string | null;
  /** Digits only, international format (e.g. 77001234567). All WhatsApp orders go here. */
  whatsapp_number: string | null;
  contact_email: string | null;
  phone: string | null;
  address: string | null;
  instagram: string | null;
  tiktok: string | null;
  youtube: string | null;
  /** Set when these values were pieced together because migration 008 is not applied yet. */
  legacy?: boolean;
}

export interface Catalog {
  products: Product[];
  categories: Category[];
  collections: Collection[];
}

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentMethod = "card" | "cash_on_delivery" | "bank_transfer" | "whatsapp";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  brand: Brand;
  product_name: string;
  product_slug: string | null;
  sku: string;
  color: string | null;
  size: string | null;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface ShippingAddress {
  full_name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postal_code?: string;
  country: string;
}

export interface Order {
  id: string;
  order_number: string;
  /** The customer opened WhatsApp from the bag; becomes an order once the shop confirms it. */
  is_request: boolean;
  user_id: string | null;
  /** Empty for orders sent from the bag to WhatsApp. */
  email: string | null;
  phone: string | null;
  customer_name: string;
  shipping_address: Partial<ShippingAddress>;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | string;
  payment_provider: string | null;
  payment_reference: string | null;
  subtotal: number;
  shipping_total: number;
  tax_total: number;
  total: number;
  currency: string;
  tracking_number: string | null;
  tracking_carrier: string | null;
  tracking_url: string | null;
  notes: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
}
