"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Img } from "@/components/shared/Img";
import { getOrderSummary, type OrderSummary } from "@/lib/checkout";
import { formatDate, formatMoney } from "@/lib/format";
import s from "@/styles/shared/commerce.module.css";

const PAYMENT_TEXT: Record<string, string> = {
  paid: "Paid — thank you.",
  pending: "Payment is being processed by the provider.",
  unpaid: "Not paid yet.",
  failed: "Payment failed. You can contact us to retry.",
  refunded: "Refunded.",
};

export function ConfirmationPage() {
  const [state, setState] = useState<{ status: "loading" | "ready" | "missing" | "error"; order?: OrderSummary; error?: string; cancelled?: boolean }>({ status: "loading" });
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const no = sp.get("order");
    const email = sp.get("email");
    if (!no || !email) return setState({ status: "missing" });
    getOrderSummary(no, email)
      .then((order) => setState(order ? { status: "ready", order, cancelled: sp.get("cancelled") === "1" } : { status: "missing" }))
      .catch((e: unknown) => setState({ status: "error", error: e instanceof Error ? e.message : "Error" }));
  }, []);

  if (state.status === "loading") return <p className={s.muted} aria-busy="true">Loading your order…</p>;
  if (state.status !== "ready" || !state.order)
    return (
      <div className={s.emptyState}>
        <h1>{state.status === "error" ? "We couldn't load this order" : "Order not found"}</h1>
        <p>{state.error ?? "Check the link in your confirmation email, or contact us with your order number."}</p>
        <Link href="/" className={s.primary}>Back to the store</Link>
      </div>
    );
  const o = state.order;
  const method = o.payment_method === "cash_on_delivery" ? "Pay on delivery" : o.payment_method === "bank_transfer" ? "Bank transfer — payment details will be emailed to you" : "Card";
  return (
    <div className={s.confirm}>
      <p className={s.eyebrow}>Order {o.order_number}</p>
      <h1 className={s.h1}>{state.cancelled ? "Payment was cancelled" : `Thank you, ${o.customer_name.split(" ")[0]}`}</h1>
      <p className={s.lead}>
        {state.cancelled ? "Your order is saved but unpaid. You can contact us to complete payment." : `We've received your order and sent a confirmation to ${o.email}.`}
      </p>
      <div className={s.statusRow}>
        <div><span>Order status</span><b>{o.status}</b></div>
        <div><span>Payment</span><b>{o.payment_status}</b><small>{PAYMENT_TEXT[o.payment_status]}</small></div>
        <div><span>Method</span><b>{method}</b></div>
        <div><span>Placed</span><b>{formatDate(o.created_at)}</b></div>
      </div>
      {o.tracking_number && <p className={s.tracking}>Tracking: <b>{o.tracking_number}</b> {o.tracking_url && <a href={o.tracking_url} target="_blank" rel="noreferrer">Track parcel →</a>}</p>}
      <div className={s.twoCol}>
        <ul className={s.miniList}>
          {o.items.map((i, k) => (
            <li key={k}>
              <span className={s.miniImg}><Img src={i.image_url} alt="" /><b>{i.quantity}</b></span>
              <span><strong>{i.product_name}</strong><small>{i.brand === "tyn" ? "TYN" : "PROATHLETIC"} · {i.color} · {i.size}</small></span>
              <span>{formatMoney(Number(i.line_total), o.currency)}</span>
            </li>
          ))}
        </ul>
        <aside className={s.summary}>
          <dl>
            <div><dt>Subtotal</dt><dd>{formatMoney(Number(o.subtotal), o.currency)}</dd></div>
            <div><dt>Delivery</dt><dd>{Number(o.shipping_total) === 0 ? "Free" : formatMoney(Number(o.shipping_total), o.currency)}</dd></div>
            <div className={s.total}><dt>Total</dt><dd>{formatMoney(Number(o.total), o.currency)}</dd></div>
          </dl>
          <p className={s.small}>Delivering to: {o.shipping_address.full_name}, {o.shipping_address.line1}, {o.shipping_address.city}</p>
        </aside>
      </div>
      <div className={s.brandBtns}>
        <Link href="/tyn/" className={s.btnTyn}>Continue with TYN</Link>
        <Link href="/proathletic/" className={s.btnPa}>Continue with PROATHLETIC</Link>
      </div>
    </div>
  );
}
