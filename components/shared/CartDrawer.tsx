"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import { useCart } from "@/lib/cart/CartContext";
import { formatMoney } from "@/lib/format";
import { useEscape, useLockBody } from "@/lib/hooks";
import { colourLabel, useI18n } from "@/lib/i18n";
import { Img } from "./Img";
import { cx, type Styles } from "./types";

/** title / emptyTitle / emptyText / checkoutLabel are i18n keys. */
interface Props {
  styles: Styles;
  freeShippingThreshold: number;
  currency?: string;
  title?: string;
  emptyTitle?: string;
  emptyText?: string;
  checkoutLabel?: string;
}

/** Slide-out bag. Behaviour is shared; every brand passes its own CSS module. */
export function CartDrawer({ styles: s, freeShippingThreshold, currency = "KZT", title = "cart.title", emptyTitle = "cart.emptyTitle", emptyText = "cart.emptyText", checkoutLabel = "cart.checkout" }: Props) {
  const cart = useCart();
  const { t, lang } = useI18n();
  const panel = useRef<HTMLElement>(null);
  const close = useCallback(() => cart.close(), [cart]);
  useLockBody(cart.isOpen);
  useEscape(close, cart.isOpen);
  useEffect(() => {
    if (cart.isOpen) panel.current?.focus();
  }, [cart.isOpen]);

  const remaining = Math.max(0, freeShippingThreshold - cart.subtotal);
  const pct = freeShippingThreshold > 0 ? Math.min(100, (cart.subtotal / freeShippingThreshold) * 100) : 100;

  return (
    <div className={cx(s.cartRoot, cart.isOpen && s.cartOpen)} aria-hidden={!cart.isOpen}>
      <div className={s.cartOverlay} onClick={close} />
      <aside ref={panel} className={s.cartPanel} role="dialog" aria-modal="true" aria-label={t(title)} tabIndex={-1}>
        <header className={s.cartHead}>
          <h2 className={s.cartTitle}>
            {t(title)} <span>({cart.count})</span>
          </h2>
          <button type="button" className={s.cartClose} onClick={close} aria-label={t("common.close")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </header>

        {cart.items.length > 0 && freeShippingThreshold > 0 && (
          <div className={s.cartShip}>
            <p>{remaining > 0 ? t("cart.awayFree", { amount: formatMoney(remaining, currency) }) : t("cart.unlockedFree")}</p>
            <div className={s.cartShipBar}><span style={{ width: `${pct}%` }} /></div>
          </div>
        )}

        {cart.items.length === 0 ? (
          <div className={s.cartEmpty}>
            <p className={s.cartEmptyTitle}>{t(emptyTitle)}</p>
            <p>{t(emptyText)}</p>
            <div className={s.cartEmptyLinks}>
              <Link href="/tyn/shop/" onClick={close}>{t("cart.shopTyn")}</Link>
              <Link href="/proathletic/shop/" onClick={close}>{t("cart.shopPa")}</Link>
            </div>
          </div>
        ) : (
          <ul className={s.cartList}>
            {cart.items.map((i) => (
              <li key={i.variantId} className={s.cartItem}>
                <Link prefetch={false} href={`/${i.brand}/products/${i.slug}/`} onClick={close} className={s.cartThumb}>
                  <Img src={i.image} alt={i.name} />
                </Link>
                <div className={s.cartInfo}>
                  <span className={s.cartBrand}>{i.brand === "tyn" ? "TYN" : "PROATHLETIC"}</span>
                  <Link prefetch={false} href={`/${i.brand}/products/${i.slug}/`} onClick={close} className={s.cartName}>{i.name}</Link>
                  <span className={s.cartMeta}>{colourLabel(lang, i.color)} / {i.size}</span>
                  <div className={s.cartRow}>
                    <div className={s.qty}>
                      <button type="button" aria-label={t("common.decrease")} onClick={() => cart.setQuantity(i.variantId, i.quantity - 1)}>−</button>
                      <span aria-live="polite">{i.quantity}</span>
                      <button type="button" aria-label={t("common.increase")} disabled={i.quantity >= i.maxQuantity} onClick={() => cart.setQuantity(i.variantId, i.quantity + 1)}>+</button>
                    </div>
                    <span className={s.cartPrice}>
                      {i.compareAt && <s>{formatMoney(i.compareAt * i.quantity, currency)}</s>}
                      {formatMoney(i.price * i.quantity, currency)}
                    </span>
                  </div>
                  <button type="button" className={s.cartRemove} onClick={() => cart.remove(i.variantId)}>{t("common.remove")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {cart.items.length > 0 && (
          <footer className={s.cartFoot}>
            <div className={s.cartSubtotal}>
              <span>{t("cart.subtotal")}</span>
              <strong>{formatMoney(cart.subtotal, currency)}</strong>
            </div>
            <p className={s.cartNote}>{t("cart.deliveryNote")}</p>
            <Link href="/checkout/" className={s.cartCheckout} onClick={close}>{t(checkoutLabel)}</Link>
            <Link href="/cart/" className={s.cartView} onClick={close}>{t("cart.viewBag")}</Link>
          </footer>
        )}
      </aside>
    </div>
  );
}
