"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { useCart } from "@/lib/cart/CartContext";
import { cardPaymentsEnabled, placeOrder, startCardPayment, type PaymentMethod } from "@/lib/checkout";
import { isSupabaseConfigured } from "@/lib/config";
import { formatMoney } from "@/lib/format";
import { colourLabel, useI18n } from "@/lib/i18n";
import { whatsappConfigured } from "@/lib/whatsapp";
import { useShippingSettings } from "./useShipping";
import { WhatsAppIcon } from "./WhatsAppIcon";
import s from "@/styles/shared/commerce.module.css";

/** City value is stored in English (for the courier); the label is translated. */
const CITIES = ["Almaty", "Astana", "Shymkent", "Karaganda", "Aktobe", "Taraz", "Pavlodar", "Ust-Kamenogorsk", "Semey", "Atyrau", "Kostanay", "Kyzylorda", "Aktau", "Oral", "Petropavl", "Turkistan", "Other"];

type Errors = Partial<Record<"email" | "name" | "phone" | "line1" | "city" | "terms", string>>;

export function CheckoutPage() {
  const cart = useCart();
  const { t, lang } = useI18n();
  const router = useRouter();
  const ship = useShippingSettings(cart.items.map((i) => i.brand), cart.subtotal);
  const [method, setMethod] = useState<PaymentMethod>(cardPaymentsEnabled ? "card" : "cash_on_delivery");
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [fatal, setFatal] = useState<string | null>(null);
  // WhatsApp checkout is on whenever a business number is configured (admin settings or env).
  const viaWhatsApp = whatsappConfigured(ship.settings);
  const payWith: PaymentMethod = viaWhatsApp ? "whatsapp" : method;

  if (!cart.ready) return <p className={s.muted}>{t("common.loading")}</p>;
  if (cart.items.length === 0)
    return (
      <div className={s.emptyState}>
        <h1>{t("co.nothing")}</h1>
        <p>{t("cart.emptyTitle")}</p>
        <div className={s.brandBtns}>
          <Link href="/tyn/shop/" className={s.btnTyn}>{t("cart.shopTyn")}</Link>
          <Link href="/proathletic/shop/" className={s.btnPa}>{t("cart.shopPa")}</Link>
        </div>
      </div>
    );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFatal(null);
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    const errs: Errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) errs.email = t("co.err.email");
    if (v("name").length < 2) errs.name = t("co.err.name");
    if (v("phone").replace(/\D/g, "").length < 10) errs.phone = t("co.err.phone");
    if (v("line1").length < 4) errs.line1 = t("co.err.line1");
    if (!v("city")) errs.city = t("co.err.city");
    if (!fd.get("terms")) errs.terms = t("co.err.terms");
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const notices = await cart.validate();
      if (notices.length) {
        setFatal(t("co.bagChanged"));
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
        paymentMethod: payWith,
      });
      cart.clear();
      if (payWith === "whatsapp") {
        // The confirmation page loads the saved order and opens WhatsApp with it pre-filled.
        router.push(`/checkout/confirmation/?order=${order.order_number}&email=${encodeURIComponent(v("email"))}&wa=1`);
        return;
      }
      if (payWith === "card") {
        window.location.href = await startCardPayment(order, v("email"));
        return;
      }
      router.push(`/checkout/confirmation/?order=${order.order_number}&email=${encodeURIComponent(v("email"))}`);
    } catch (err) {
      setFatal(err instanceof Error ? err.message : t("co.failed"));
      setSubmitting(false);
    }
  }

  const err = (k: keyof Errors) => errors[k] && <span className={s.fieldErr}>{errors[k]}</span>;

  return (
    <form className={s.twoCol} onSubmit={onSubmit} noValidate>
      <section className={s.form}>
        <h1 className={s.h1}>{t("cart.checkout")}</h1>
        {!isSupabaseConfigured && (
          <p className={s.warn} role="note">{t("co.demo")}</p>
        )}
        <fieldset>
          <legend>1. {t("co.contact")}</legend>
          <label>{t("form.email")}<input name="email" type="email" autoComplete="email" required />{err("email")}</label>
          <label>{t("form.phone")}<input name="phone" type="tel" autoComplete="tel" placeholder="+7 7__ ___ __ __" required />{err("phone")}</label>
        </fieldset>
        <fieldset>
          <legend>2. {t("co.address")}</legend>
          <label className={s.full}>{t("co.fullName")}<input name="name" autoComplete="name" required />{err("name")}</label>
          <label className={s.full}>{t("co.line1")}<input name="line1" autoComplete="address-line1" required />{err("line1")}</label>
          <label className={s.full}>{t("co.line2")}<input name="line2" autoComplete="address-line2" /></label>
          <label>{t("co.city")}
            <select name="city" defaultValue="" required>
              <option value="" disabled>{t("co.chooseCity")}</option>
              {CITIES.map((c) => <option key={c} value={c}>{t(`city.${c}`)}</option>)}
            </select>
            {err("city")}
          </label>
          <label>{t("co.postal")}<input name="postal" autoComplete="postal-code" inputMode="numeric" /></label>
          <label className={s.full}>{t("co.notes")}<textarea name="notes" rows={3} /></label>
        </fieldset>
        <fieldset>
          <legend>3. {t("co.delivery")}</legend>
          <div className={s.choice}>
            <input type="radio" checked readOnly id="std" />
            <label htmlFor="std"><b>{t("co.courier")}</b><span>{t("co.courierText")}</span></label>
            <strong>{ship.fee === 0 ? t("common.free") : formatMoney(ship.fee)}</strong>
          </div>
        </fieldset>
        {viaWhatsApp ? (
          <fieldset>
            <legend>4. {t("co.payment")}</legend>
            <div className={s.waNote}>
              <WhatsAppIcon className={s.waIcon} />
              <span><b>{t("wa.co.title")}</b><span>{t("wa.co.text")}</span></span>
            </div>
          </fieldset>
        ) : (
          <fieldset>
            <legend>4. {t("co.payment")}</legend>
            {cardPaymentsEnabled ? (
              <label className={s.choice}>
                <input type="radio" name="pm" checked={method === "card"} onChange={() => setMethod("card")} />
                <span><b>{t("co.card")}</b><span>{t("co.cardText")}</span></span>
              </label>
            ) : (
              <p className={s.small}>{t("co.noCard")}</p>
            )}
            <label className={s.choice}>
              <input type="radio" name="pm" checked={method === "cash_on_delivery"} onChange={() => setMethod("cash_on_delivery")} />
              <span><b>{t("co.cod")}</b><span>{t("co.codText")}</span></span>
            </label>
            <label className={s.choice}>
              <input type="radio" name="pm" checked={method === "bank_transfer"} onChange={() => setMethod("bank_transfer")} />
              <span><b>{t("co.bank")}</b><span>{t("co.bankText")}</span></span>
            </label>
          </fieldset>
        )}
        <label className={s.terms}>
          <input type="checkbox" name="terms" /> {t("co.agree")} <Link href="/returns/">{t("pdp.returnsPolicy")}</Link> · <Link href="/shipping/">{t("co.deliveryTerms")}</Link>
        </label>
        {err("terms")}
        {fatal && <p className={s.error} role="alert">{fatal} {fatal === t("co.bagChanged") && <Link href="/cart/">{t("co.review")} →</Link>}</p>}
        <button type="submit" className={viaWhatsApp ? `${s.primary} ${s.waBtn}` : s.primary} disabled={submitting || !isSupabaseConfigured || !ship.ready}>
          {viaWhatsApp && !submitting && <WhatsAppIcon className={s.waBtnIcon} />}
          {submitting
            ? t("co.placing")
            : payWith === "card"
              ? t("co.pay", { amount: formatMoney(cart.subtotal + ship.fee) })
              : `${t("co.place")} · ${formatMoney(cart.subtotal + ship.fee)}`}
        </button>
        {viaWhatsApp && <p className={s.small}>{t("wa.co.after")}</p>}
      </section>

      <aside className={s.summary}>
        <h2>{t("cart.summary")}</h2>
        <ul className={s.miniList}>
          {cart.items.map((i) => (
            <li key={i.variantId}>
              <span className={s.miniImg}><Img src={i.image} alt="" /><b>{i.quantity}</b></span>
              <span><strong>{i.name}</strong><small>{i.brand === "tyn" ? "TYN" : "PROATHLETIC"} · {colourLabel(lang, i.color)} · {i.size}</small></span>
              <span>{formatMoney(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl>
          <div><dt>{t("cart.subtotal")}</dt><dd>{formatMoney(cart.subtotal)}</dd></div>
          <div><dt>{t("co.delivery")}</dt><dd>{ship.fee === 0 ? t("common.free") : formatMoney(ship.fee)}</dd></div>
          <div className={s.total}><dt>{t("cart.total")}</dt><dd>{formatMoney(cart.subtotal + ship.fee)}</dd></div>
        </dl>
        <p className={s.small}>{t("co.reserved")}</p>
        <Link href="/cart/" className={s.linkBtn}>{t("co.editBag")}</Link>
      </aside>
    </form>
  );
}
