"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { useCart } from "@/lib/cart/CartContext";
import { cardPaymentsEnabled, placeOrder, startCardPayment, type PaymentMethod } from "@/lib/checkout";
import { isSupabaseConfigured } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { useShippingSettings } from "./useShipping";
import s from "@/styles/shared/commerce.module.css";

const CITIES = ["Almaty", "Astana", "Shymkent", "Karaganda", "Aktobe", "Taraz", "Pavlodar", "Ust-Kamenogorsk", "Semey", "Atyrau", "Kostanay", "Kyzylorda", "Aktau", "Oral", "Petropavl", "Turkistan", "Other"];

type Errors = Partial<Record<"email" | "name" | "phone" | "line1" | "city" | "terms", string>>;

export function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const ship = useShippingSettings(cart.items.map((i) => i.brand), cart.subtotal);
  const [method, setMethod] = useState<PaymentMethod>(cardPaymentsEnabled ? "card" : "cash_on_delivery");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);

  if (!cart.ready) return <p className={s.muted}>Loading…</p>;
  if (cart.items.length === 0)
    return (
      <div className={s.emptyState}>
        <h1>Nothing to check out</h1>
        <p>Your bag is empty.</p>
        <div className={s.brandBtns}>
          <Link href="/tyn/shop/" className={s.btnTyn}>Shop TYN</Link>
          <Link href="/proathletic/shop/" className={s.btnPa}>Shop PROATHLETIC</Link>
        </div>
      </div>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFatal(null);
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    const errs: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) errs.email = "Enter a valid email.";
    if (v("name").length < 2) errs.name = "Enter your full name.";
    if (v("phone").replace(/\D/g, "").length < 10) errs.phone = "Enter a phone number (+7 …).";
    if (v("line1").length < 4) errs.line1 = "Enter street and house number.";
    if (!v("city")) errs.city = "Choose a city.";
    if (!fd.get("terms")) errs.terms = "Please accept the terms.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const notices = await cart.validate();
      if (notices.length) {
        setFatal("Your bag changed because stock or prices were updated — please review it before placing the order.");
        setSubmitting(false);
        return;
      }
      const order = await placeOrder({
        items: cart.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
        email: v("email"),
        name: v("name"),
        phone: v("phone"),
        address: { full_name: v("name"), phone: v("phone"), line1: v("line1"), line2: v("line2") || undefined, city: v("city"), region: v("region") || undefined, postal_code: v("postal") || undefined, country: "KZ" },
        notes: v("notes") || undefined,
        paymentMethod: method,
      });
      cart.clear();
      if (method === "card") {
        window.location.href = await startCardPayment(order, v("email"));
        return;
      }
      router.push(`/checkout/confirmation/?order=${order.order_number}&email=${encodeURIComponent(v("email"))}`);
    } catch (err) {
      setFatal(err instanceof Error ? err.message : "Could not place the order.");
      setSubmitting(false);
    }
  }

  const err = (k: keyof Errors) => errors[k] && <span className={s.fieldErr}>{errors[k]}</span>;

  return (
    <form className={s.twoCol} onSubmit={onSubmit} noValidate>
      <section className={s.form}>
        <h1 className={s.h1}>Checkout</h1>
        {!isSupabaseConfigured && (
          <p className={s.warn} role="note">Demo mode: the store backend is not connected, so orders cannot be placed. Configure Supabase (see README) to enable checkout.</p>
        )}
        <fieldset>
          <legend>1. Contact</legend>
          <label>Email<input name="email" type="email" autoComplete="email" required />{err("email")}</label>
          <label>Phone<input name="phone" type="tel" autoComplete="tel" placeholder="+7 7__ ___ __ __" required />{err("phone")}</label>
        </fieldset>
        <fieldset>
          <legend>2. Delivery address</legend>
          <label className={s.full}>Full name<input name="name" autoComplete="name" required />{err("name")}</label>
          <label className={s.full}>Street, house, apartment<input name="line1" autoComplete="address-line1" required />{err("line1")}</label>
          <label className={s.full}>Entrance, floor, landmark (optional)<input name="line2" autoComplete="address-line2" /></label>
          <label>City
            <select name="city" defaultValue="" required>
              <option value="" disabled>Choose city</option>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            {err("city")}
          </label>
          <label>Postal code (optional)<input name="postal" autoComplete="postal-code" inputMode="numeric" /></label>
          <label className={s.full}>Order notes (optional)<textarea name="notes" rows={3} /></label>
        </fieldset>
        <fieldset>
          <legend>3. Delivery</legend>
          <div className={s.choice}>
            <input type="radio" checked readOnly id="std" />
            <label htmlFor="std"><b>Courier delivery</b><span>Almaty & Astana 1–2 days · rest of Kazakhstan 2–5 days</span></label>
            <strong>{ship.fee === 0 ? "Free" : formatMoney(ship.fee)}</strong>
          </div>
        </fieldset>
        <fieldset>
          <legend>4. Payment</legend>
          {cardPaymentsEnabled ? (
            <label className={s.choice}>
              <input type="radio" name="pm" checked={method === "card"} onChange={() => setMethod("card")} />
              <span><b>Card (Visa / Mastercard)</b><span>Secure hosted payment page. Your card details never touch our servers.</span></span>
            </label>
          ) : (
            <p className={s.small}>Online card payment is not enabled for this store yet. Choose an offline method below — your order stays <b>unpaid</b> until the team confirms payment.</p>
          )}
          <label className={s.choice}>
            <input type="radio" name="pm" checked={method === "cash_on_delivery"} onChange={() => setMethod("cash_on_delivery")} />
            <span><b>Pay on delivery</b><span>Cash or card to the courier.</span></span>
          </label>
          <label className={s.choice}>
            <input type="radio" name="pm" checked={method === "bank_transfer"} onChange={() => setMethod("bank_transfer")} />
            <span><b>Bank transfer</b><span>We email payment details after you place the order. Items are reserved for 48 hours.</span></span>
          </label>
        </fieldset>
        <label className={s.terms}>
          <input type="checkbox" name="terms" /> I agree to the <Link href="/returns/">returns policy</Link> and <Link href="/shipping/">delivery terms</Link>.
        </label>
        {err("terms")}
        {fatal && <p className={s.error} role="alert">{fatal} {fatal.includes("review") && <Link href="/cart/">Review bag →</Link>}</p>}
        <button type="submit" className={s.primary} disabled={submitting || !isSupabaseConfigured}>
          {submitting ? "Placing order…" : method === "card" ? `Pay ${formatMoney(cart.subtotal + ship.fee)}` : `Place order · ${formatMoney(cart.subtotal + ship.fee)}`}
        </button>
      </section>

      <aside className={s.summary}>
        <h2>Summary</h2>
        <ul className={s.miniList}>
          {cart.items.map((i) => (
            <li key={i.variantId}>
              <span className={s.miniImg}><Img src={i.image} alt="" /><b>{i.quantity}</b></span>
              <span><strong>{i.name}</strong><small>{i.brand === "tyn" ? "TYN" : "PROATHLETIC"} · {i.color} · {i.size}</small></span>
              <span>{formatMoney(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatMoney(cart.subtotal)}</dd></div>
          <div><dt>Delivery</dt><dd>{ship.fee === 0 ? "Free" : formatMoney(ship.fee)}</dd></div>
          <div className={s.total}><dt>Total</dt><dd>{formatMoney(cart.subtotal + ship.fee)}</dd></div>
        </dl>
        <p className={s.small}>VAT included. Stock is reserved when the order is placed.</p>
        <Link href="/cart/" className={s.linkBtn}>Edit bag</Link>
      </aside>
    </form>
  );
}
