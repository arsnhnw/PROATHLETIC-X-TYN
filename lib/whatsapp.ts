/**
 * Orders through WhatsApp.
 *
 * The bag builds a message with every line and the total and opens the official
 * click-to-chat link https://wa.me/<number>?text=<encoded message>. Nothing is
 * sent on the customer's behalf: they see the text in WhatsApp and press Send.
 * The same request is noted in the database (request_whatsapp_order) so the
 * admin finds it under Orders; there the prices come from the database.
 */
import type { CartItem } from "@/lib/cart/CartContext";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL, WHATSAPP_NUMBER } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { colourLabel, translate, type Lang } from "@/lib/i18n";
import type { OrderSummary } from "@/lib/checkout";
import type { SiteSettings } from "@/lib/types";

/**
 * Normalises a phone number to the digits-only international form wa.me expects.
 * Kazakh local numbers written as 8 7XX … are converted to 7 7XX ….
 * Returns null when the result can't be a valid number (8–15 digits; 11 for +7).
 */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("8")) d = `7${d.slice(1)}`;
  if (d.startsWith("00")) d = d.slice(2);
  // Country code 7 (Kazakhstan, Russia) numbers are always 11 digits.
  if (d.startsWith("7") && d.length !== 11) return null;
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/** The shop's WhatsApp number: /admin → Site, or NEXT_PUBLIC_WHATSAPP_NUMBER. Null when neither is set. */
export function siteWhatsAppNumber(site: Pick<SiteSettings, "whatsapp_number">): string | null {
  return normalizeWhatsAppNumber(site.whatsapp_number) ?? normalizeWhatsAppNumber(WHATSAPP_NUMBER);
}

export function whatsappUrl(number: string, text: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

const BRAND_NAME: Record<string, string> = { tyn: "TYN", proathletic: "PROATHLETIC" };

/**
 * Builds the pre-filled order message in the customer's language.
 * *Asterisks* render as bold in WhatsApp.
 */
export function buildOrderMessage(o: OrderSummary, lang: Lang): string {
  const t = (k: string, v?: Record<string, string | number>) => translate(lang, k, v);
  const money = (n: number | string) => formatMoney(Number(n), o.currency);
  const order = ["tyn", "proathletic"];
  const brands = [...new Set(o.brands?.length ? o.brands : o.items.map((i) => i.brand))]
    .sort((x, y) => order.indexOf(x) - order.indexOf(y))
    .map((b) => BRAND_NAME[b] ?? b);
  const mixed = brands.length > 1;
  const a = o.shipping_address;
  const city = t(`city.${a.city}`);
  const address = [a.line1, a.line2, a.postal_code].filter(Boolean).join(", ");

  const L: string[] = [];
  L.push(t("wa.hello"), "");
  L.push(`*${t("wa.orderInfo")}*`);
  L.push(`${t("wa.orderNumber")}: #${o.order_number}`);
  L.push(`${t("wa.brand")}: ${brands.join(" / ")}`, "");
  L.push(`*${t("wa.products")}:*`);
  o.items.forEach((i, k) => {
    L.push(`${k + 1}. ${mixed ? `[${BRAND_NAME[i.brand] ?? i.brand}] ` : ""}${i.product_name}`);
    if (i.size) L.push(`   • ${t("wa.size")}: ${i.size}`);
    if (i.color) L.push(`   • ${t("wa.color")}: ${colourLabel(lang, i.color)}`);
    L.push(`   • ${t("wa.qty")}: ${i.quantity}`);
    L.push(`   • ${t("wa.price")}: ${money(i.unit_price)}${i.quantity > 1 ? ` (× ${i.quantity} = ${money(i.line_total)})` : ""}`);
    if (i.sku) L.push(`   • ${t("wa.sku")}: ${i.sku}`);
  });
  L.push("");
  L.push(`*${t("wa.customer")}:*`);
  L.push(`• ${t("wa.name")}: ${o.customer_name}`);
  L.push(`• ${t("wa.phone")}: ${o.phone || a.phone}`);
  L.push(`• ${t("wa.city")}: ${city}`);
  L.push(`• ${t("wa.address")}: ${address}`);
  if (o.notes) L.push(`• ${t("wa.notes")}: ${o.notes}`);
  L.push("");
  L.push(`*${t("wa.summary")}:*`);
  L.push(`• ${t("wa.subtotal")}: ${money(o.subtotal)}`);
  L.push(`• ${t("wa.delivery")}: ${Number(o.shipping_total) === 0 ? t("co.byAgreement") : money(o.shipping_total)}`);
  L.push(`• ${t("wa.total")}: ${money(o.total)}`);
  L.push("");
  L.push(t("wa.closing"));
  return L.join("\n");
}

/** "TYN Oversized Hoodie": the brand goes first unless the name already starts with it. */
export function nameWithBrand(i: Pick<CartItem, "brand" | "name">): string {
  const brand = BRAND_NAME[i.brand];
  return new RegExp(`^${brand}\\b`, "i").test(i.name) ? i.name : `${brand} ${i.name}`;
}

/** Message for the ORDER VIA WHATSAPP button, built from the bag. The customer sends it themselves. */
export function buildCartMessage(items: CartItem[], lang: Lang, extra: { ref?: string | null; name?: string; phone?: string } = {}): string {
  const t = (k: string) => translate(lang, k);
  const money = (n: number) => formatMoney(n).replace(/[\u00a0\u202f]/g, " ");
  const L: string[] = [t("order.hello"), ""];
  items.forEach((i, k) => {
    L.push(`${k + 1}. ${nameWithBrand(i)}`);
    L.push(`${t("wa.size")}: ${i.size}`);
    if (i.color && i.color !== "Default") L.push(`${t("wa.color")}: ${colourLabel(lang, i.color)}`);
    L.push(`${t("wa.qty")}: ${i.quantity}`);
    L.push(`${t("wa.price")}: ${money(i.price)}`);
  });
  L.push("", `${t("cart.total")}: ${money(items.reduce((n, i) => n + i.price * i.quantity, 0))}`);
  if (extra.name?.trim()) L.push(`${t("order.name")}: ${extra.name.trim()}`);
  if (extra.phone?.trim()) L.push(`${t("wa.phone")}: ${extra.phone.trim()}`);
  if (extra.ref) L.push(`${t("order.ref")}: ${extra.ref}`);
  L.push(t("order.closing"));
  return L.join("\n");
}

/** The saved request in /admin → Orders carries this number (see request_whatsapp_order). */
export const requestNumber = (token: string) => `WA-${token.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

/**
 * Notes the request in the database so the admin sees it under Orders → WhatsApp requests.
 * It is not an order until the shop confirms it. Runs next
 * to opening WhatsApp and never blocks it; `keepalive` lets it finish even when
 * the phone switches to the WhatsApp app. Prices are looked up in the database.
 */
export function saveWhatsAppRequest(token: string, items: CartItem[], customer: { name: string; phone: string }): void {
  if (!isSupabaseConfigured) return;
  fetch(`${SUPABASE_URL}/rest/v1/rpc/request_whatsapp_order`, {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ p_token: token, p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })), p_customer: customer }),
  }).catch(() => undefined);
}

/** WhatsApp link for an order that is already saved, or null when no number is configured. */
export function orderWhatsAppLink(o: OrderSummary, number: string | null, lang: Lang): { url: string; number: string; text: string } | null {
  if (!number) return null;
  const text = buildOrderMessage(o, lang);
  return { url: whatsappUrl(number, text), number, text };
}
