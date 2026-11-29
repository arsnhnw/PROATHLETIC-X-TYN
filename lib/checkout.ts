import { PAYMENT_PROVIDER } from "@/lib/config";
import { getSupabase } from "@/lib/supabase/client";
import type { PaymentMethod, ShippingAddress } from "@/lib/types";

export type { PaymentMethod };

export interface PlaceOrderInput {
  items: { variant_id: string; quantity: number }[];
  email: string;
  name: string;
  phone: string;
  address: ShippingAddress;
  notes?: string;
  paymentMethod: PaymentMethod;
}

export interface PlacedOrder {
  order_id: string;
  order_number: string;
  total: number;
  currency: string;
}

/** Card payments are only offered when a provider is configured (see supabase/functions). */
export const cardPaymentsEnabled = PAYMENT_PROVIDER === "stripe";

/**
 * Creates the order through the `place_order` Postgres function, which runs with
 * elevated rights inside the database: it re-reads prices, checks every variant is
 * published and in stock, locks and decrements inventory, and computes shipping.
 * The browser never sends prices — only variant ids and quantities.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
  const sb = getSupabase();
  if (!sb) throw new Error("Checkout is disabled in demo mode — the store backend (Supabase) is not connected.");
  const call = (method: PaymentMethod) =>
    sb.rpc("place_order", {
      p_items: input.items,
      p_customer: { email: input.email, name: input.name, phone: input.phone },
      p_shipping: input.address,
      p_payment_method: method,
      p_notes: input.notes ?? null,
    });
  let { data, error } = await call(input.paymentMethod);
  // A database that hasn't received migration 006 yet doesn't know "whatsapp":
  // record the order as pay-on-delivery instead of failing, so WhatsApp checkout keeps working.
  if (error && input.paymentMethod === "whatsapp" && /unsupported payment method/i.test(error.message)) {
    ({ data, error } = await call("cash_on_delivery"));
  }
  if (error) throw new Error(error.message);
  return data as PlacedOrder;
}

/**
 * Starts a hosted card payment. The Edge Function creates the provider session
 * server-side (secret key never reaches the browser); the order is only marked
 * paid by the provider webhook after signature verification.
 */
export async function startCardPayment(order: PlacedOrder, email: string): Promise<string> {
  const sb = getSupabase();
  if (!sb || !cardPaymentsEnabled) throw new Error("Card payments are not configured.");
  const origin = window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH || "");
  const { data, error } = await sb.functions.invoke("create-checkout", {
    body: { order_number: order.order_number, email, success_url: `${origin}/checkout/confirmation/?order=${order.order_number}&email=${encodeURIComponent(email)}`, cancel_url: `${origin}/checkout/confirmation/?order=${order.order_number}&email=${encodeURIComponent(email)}&cancelled=1` },
  });
  if (error) throw new Error(error.message);
  const url = (data as { url?: string })?.url;
  if (!url) throw new Error("Payment provider did not return a checkout URL.");
  return url;
}

export interface OrderSummary {
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  customer_name: string;
  email: string;
  /** Present once migration 006 is applied (older databases fall back to shipping_address.phone). */
  phone?: string | null;
  notes?: string | null;
  brands?: string[];
  subtotal: number;
  shipping_total: number;
  tax_total: number;
  total: number;
  currency: string;
  created_at: string;
  tracking_number: string | null;
  tracking_url: string | null;
  shipping_address: ShippingAddress;
  items: { product_name: string; brand: string; sku?: string; color: string | null; size: string | null; quantity: number; unit_price: number; line_total: number; image_url: string | null }[];
}

/** Guest order lookup — requires order number AND the email used at checkout. */
export async function getOrderSummary(orderNumber: string, email: string): Promise<OrderSummary | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc("get_order_summary", { p_order_number: orderNumber, p_email: email });
  if (error) throw new Error(error.message);
  return (data as OrderSummary | null) ?? null;
}
