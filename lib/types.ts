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

export type BannerPlacement = "hero" | "campaign" | "promo" | "story";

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
  image_url: string | null;
  mobile_image_url: string | null;
  position: number;
  is_active: boolean;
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
  sections: HomeSections;
}

export interface Catalog {
  products: Product[];
  categories: Category[];
  collections: Collection[];
}

export interface BrandContent {
  banners: Banner[];
  settings: StoreSettings;
}

export type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";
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
  user_id: string | null;
  email: string;
  phone: string | null;
  customer_name: string;
  shipping_address: ShippingAddress;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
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
