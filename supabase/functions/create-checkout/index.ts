// Supabase Edge Function: create a Stripe Checkout Session for an existing order.
// Deploy:  supabase functions deploy create-checkout
// Secrets: supabase secrets set STRIPE_SECRET_KEY=sk_live_... ALLOWED_ORIGINS=https://your-site
// The amount is read from the database (orders.total) — never from the browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const ALLOWED = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function cors(origin: string | null) {
  const allow = origin && (ALLOWED.length === 0 || ALLOWED.includes(origin)) ? origin : ALLOWED[0] ?? "*";
  return { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
}
const json = (body: unknown, status: number, h: Record<string, string>) => new Response(JSON.stringify(body), { status, headers: { ...h, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const h = cors(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, h);
  if (!STRIPE_KEY) return json({ error: "Payments are not configured" }, 503, h);

  const { order_number, email, success_url, cancel_url } = await req.json().catch(() => ({}));
  if (!order_number || !email || !success_url || !cancel_url) return json({ error: "Missing parameters" }, 400, h);
  for (const u of [success_url, cancel_url]) {
    const o = new URL(u).origin;
    if (ALLOWED.length && !ALLOWED.includes(o)) return json({ error: "Redirect not allowed" }, 400, h);
  }

  // service role is only available inside the function runtime
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: order, error } = await admin
    .from("orders")
    .select("id, order_number, email, total, currency, payment_status, payment_method")
    .eq("order_number", String(order_number).toUpperCase())
    .maybeSingle();
  if (error || !order || order.email.toLowerCase() !== String(email).toLowerCase()) return json({ error: "Order not found" }, 404, h);
  if (order.payment_method !== "card") return json({ error: "Order is not a card order" }, 400, h);
  if (order.payment_status === "paid") return json({ error: "Order already paid" }, 409, h);

  // KZT has 2 decimal places in Stripe's API (amount in tiyn)
  const form = new URLSearchParams({
    mode: "payment",
    success_url,
    cancel_url,
    customer_email: order.email,
    client_reference_id: order.id,
    "metadata[order_id]": order.id,
    "metadata[order_number]": order.order_number,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": order.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(Math.round(Number(order.total) * 100)),
    "line_items[0][price_data][product_data][name]": `Order ${order.order_number} — TYN × PROATHLETIC`,
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `checkout-${order.id}-${Date.now() >> 16}` },
    body: form,
  });
  const session = await res.json();
  if (!res.ok) return json({ error: session?.error?.message ?? "Payment provider error" }, 502, h);

  await admin.from("orders").update({ payment_status: "pending", payment_provider: "stripe", payment_reference: session.id }).eq("id", order.id);
  return json({ url: session.url }, 200, h);
});
