export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const SUPABASE_BUCKET = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || "media";
export const PAYMENT_PROVIDER = process.env.NEXT_PUBLIC_PAYMENT_PROVIDER || "";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
/**
 * Default business WhatsApp number for checkout (digits, international format).
 * A number saved per brand in /admin → Settings takes precedence over this one.
 * The number is public by nature: it appears in every wa.me link.
 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";

/** True when the storefront is connected to a Supabase project. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const INSTAGRAM_URL = "https://www.instagram.com/pro.tyn.kz";
export const INSTAGRAM_HANDLE = "@pro.tyn.kz";

/**
 * Seed images live in /public/media and are referenced as "/media/…".
 * When the site is served from a sub-path (GitHub Pages) they need the base path.
 * Absolute URLs (Supabase Storage) are returned untouched.
 */
export function assetUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (/^(https?:)?\/\//.test(url) || url.startsWith("data:") || url.startsWith("blob:")) return url;
  if (url.startsWith("/")) return `${BASE_PATH}${url}`;
  return url;
}
