// Supabase Edge Function: Stripe webhook. Marks orders paid ONLY after verifying
// the Stripe signature. Deploy with --no-verify-jwt (Stripe does not send a JWT):
//   supabase functions deploy stripe-webhook --no-verify-jwt
//   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
// Stripe dashboard → Webhooks → endpoint https://<project>.functions.supabase.co/stripe-webhook
// events: checkout.session.completed, checkout.session.async_payment_succeeded,
//         checkout.session.async_payment_failed, checkout.session.expired
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const TOLERANCE_S = 300;

async function verify(payload: string, header: string | null): Promise<boolean> {
  if (!header || !SECRET) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > TOLERANCE_S) return false;
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${payload}`));
  const expected = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === expected.length && [...s].reduce((acc, c, i) => acc | (c.charCodeAt(0) ^ expected.charCodeAt(i)), 0) === 0);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const payload = await req.text();
  if (!(await verify(payload, req.headers.get("stripe-signature")))) return new Response("Invalid signature", { status: 400 });

  const event = JSON.parse(payload);
  const session = event?.data?.object ?? {};
  const orderId = session?.metadata?.order_id;
  if (!orderId) return new Response("ignored", { status: 200 });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let patch: Record<string, string> | null = null;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      if (session.payment_status === "paid") patch = { payment_status: "paid", status: "confirmed", payment_reference: session.payment_intent ?? session.id };
      break;
    case "checkout.session.async_payment_failed":
      patch = { payment_status: "failed" };
      break;
    case "checkout.session.expired":
      patch = { payment_status: "unpaid" };
      break;
  }
  if (patch) {
    const { error } = await admin.from("orders").update(patch).eq("id", orderId).neq("payment_status", "paid");
    if (error) return new Response(error.message, { status: 500 });
  }
  return new Response("ok", { status: 200 });
});
