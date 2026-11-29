/**
 * WhatsApp checkout.
 *
 * Flow: the order is first saved in the database by `place_order` (prices,
 * stock and shipping are computed there). The message below is then built from
 * the order as the database returned it (`get_order_summary`), so the numbers
 * the customer sends are the authoritative ones, never values from the browser.
 * Finally the customer is sent to the official click-to-chat link:
 *   https://wa.me/<number>?text=<encoded message>
 */
import { WHATSAPP_NUMBER } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { colourLabel, translate, type Lang } from "@/lib/i18n";
import type { OrderSummary } from "@/lib/checkout";
import type { Brand, StoreSettings } from "@/lib/types";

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

/** The brand that accounts for most of the order value decides which number is used. */
export function primaryBrand(items: { brand: string; line_total: number | string }[]): Brand | null {
  const sums = new Map<string, number>();
  for (const i of items) sums.set(i.brand, (sums.get(i.brand) ?? 0) + Number(i.line_total));
  let best: string | null = null;
  for (const [b, v] of sums) if (best === null || v > (sums.get(best) ?? 0)) best = b;
  return best === "tyn" || best === "proathletic" ? best : null;
}

/**
 * Number for an order: the primary brand's number from /admin → Settings, then
 * any brand's number, then NEXT_PUBLIC_WHATSAPP_NUMBER. Null when none is set.
 */
export function resolveWhatsAppNumber(settings: Pick<StoreSettings, "brand" | "whatsapp_number">[], brand: Brand | null): string | null {
  const own = settings.find((s) => s.brand === brand);
  return (
    normalizeWhatsAppNumber(own?.whatsapp_number) ??
    settings.map((s) => normalizeWhatsAppNumber(s.whatsapp_number)).find(Boolean) ??
    normalizeWhatsAppNumber(WHATSAPP_NUMBER)
  );
}

/** True when WhatsApp checkout can be used at all (a number is configured somewhere). */
export function whatsappConfigured(settings: Pick<StoreSettings, "brand" | "whatsapp_number">[]): boolean {
  return resolveWhatsAppNumber(settings, null) !== null;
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
  L.push(`• ${t("wa.delivery")}: ${Number(o.shipping_total) === 0 ? t("common.free") : money(o.shipping_total)}`);
  L.push(`• ${t("wa.total")}: ${money(o.total)}`);
  L.push("");
  L.push(t("wa.closing"));
  return L.join("\n");
}

/** Everything the UI needs to send an order to WhatsApp, or null when no number is configured. */
export function orderWhatsAppLink(o: OrderSummary, settings: Pick<StoreSettings, "brand" | "whatsapp_number">[], lang: Lang): { url: string; number: string; text: string } | null {
  const number = resolveWhatsAppNumber(settings, primaryBrand(o.items));
  if (!number) return null;
  const text = buildOrderMessage(o, lang);
  return { url: whatsappUrl(number, text), number, text };
}
