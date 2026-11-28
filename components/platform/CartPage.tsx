"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Img } from "@/components/shared/Img";
import { useCart } from "@/lib/cart/CartContext";
import { formatMoney } from "@/lib/format";
import { useShippingSettings } from "./useShipping";
import s from "@/styles/shared/commerce.module.css";

export function CartPage() {
  const cart = useCart();
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ship = useShippingSettings(cart.items.map((i) => i.brand), cart.subtotal);

  useEffect(() => {
    if (!cart.ready || cart.items.length === 0) return;
    setChecking(true);
    cart
      .validate()
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : "Could not verify stock"))
      .finally(() => setChecking(false));
    // validate once when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready]);

  if (!cart.ready) return <p className={s.muted}>Loading your bag…</p>;

  if (cart.items.length === 0)
    return (
      <div className={s.emptyState}>
        <h1>Your bag is empty</h1>
        <p>Your bag is shared between both stores — add something from either brand.</p>
        <div className={s.brandBtns}>
          <Link href="/tyn/shop/" className={s.btnTyn}>Shop TYN</Link>
          <Link href="/proathletic/shop/" className={s.btnPa}>Shop PROATHLETIC</Link>
        </div>
      </div>
    );

  const groups = (["tyn", "proathletic"] as const).map((b) => ({ brand: b, items: cart.items.filter((i) => i.brand === b) })).filter((g) => g.items.length);

  return (
    <div className={s.twoCol}>
      <section>
        <h1 className={s.h1}>Your bag <span>({cart.count})</span></h1>
        {checking && <p className={s.muted}>Checking live stock…</p>}
        {err && <p className={s.error}>{err}</p>}
        {cart.notices.length > 0 && (
          <ul className={s.notices} role="status">
            {cart.notices.map((n) => <li key={n.variantId + n.message}>{n.message}</li>)}
          </ul>
        )}
        {groups.map((g) => (
          <div key={g.brand} className={s.group}>
            <p className={g.brand === "tyn" ? s.tagTyn : s.tagPa}>{g.brand === "tyn" ? "TYN" : "PROATHLETIC"}</p>
            <ul>
              {g.items.map((i) => (
                <li key={i.variantId} className={s.line}>
                  <Link href={`/${i.brand}/products/${i.slug}/`} className={s.lineImg}><Img src={i.image} alt={i.name} /></Link>
                  <div className={s.lineInfo}>
                    <Link href={`/${i.brand}/products/${i.slug}/`} className={s.lineName}>{i.name}</Link>
                    <span className={s.muted}>{i.color} · {i.size} · SKU {i.sku}</span>
                    <span className={s.muted}>{formatMoney(i.price)} each{i.maxQuantity <= 3 ? ` · only ${i.maxQuantity} left` : ""}</span>
                    <button type="button" className={s.linkBtn} onClick={() => cart.remove(i.variantId)}>Remove</button>
                  </div>
                  <div className={s.qty}>
                    <button type="button" aria-label="Decrease" onClick={() => cart.setQuantity(i.variantId, i.quantity - 1)}>−</button>
                    <span>{i.quantity}</span>
                    <button type="button" aria-label="Increase" disabled={i.quantity >= i.maxQuantity} onClick={() => cart.setQuantity(i.variantId, i.quantity + 1)}>+</button>
                  </div>
                  <strong className={s.lineTotal}>{formatMoney(i.price * i.quantity)}</strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <aside className={s.summary}>
        <h2>Order summary</h2>
        <dl>
          <div><dt>Subtotal</dt><dd>{formatMoney(cart.subtotal)}</dd></div>
          <div><dt>Delivery (estimate)</dt><dd>{ship.fee === 0 ? "Free" : formatMoney(ship.fee)}</dd></div>
          <div className={s.total}><dt>Total</dt><dd>{formatMoney(cart.subtotal + ship.fee)}</dd></div>
        </dl>
        {ship.remaining > 0 && <p className={s.muted}>Add {formatMoney(ship.remaining)} more for free delivery.</p>}
        <Link href="/checkout/" className={s.primary}>Continue to checkout</Link>
        <p className={s.small}>Prices include VAT. Final delivery cost and stock are confirmed when you place the order.</p>
      </aside>
    </div>
  );
}
