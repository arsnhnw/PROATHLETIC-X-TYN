"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import { useCart } from "@/lib/cart/CartContext";
import { formatMoney } from "@/lib/format";
import { useEscape, useLockBody } from "@/lib/hooks";
import { colourLabel, useI18n } from "@/lib/i18n";
import { WhatsAppOrder } from "@/components/platform/WhatsAppOrder";
import { Img } from "./Img";
import { cx, type Styles } from "./types";

/** Slide-out bag with the WhatsApp order button. */
export function CartDrawer({ styles: s }: { styles: Styles }) {
  const cart = useCart();
  const { t, lang } = useI18n();
  const panel = useRef<HTMLElement>(null);
  const close = useCallback(() => cart.close(), [cart]);
  useLockBody(cart.isOpen);
  useEscape(close, cart.isOpen);
  useEffect(() => {
    if (cart.isOpen) panel.current?.focus();
  }, [cart.isOpen]);

  // fresh prices and stock every time the bag opens, so the message carries the right numbers
  const { validate, isOpen } = cart;
  useEffect(() => {
    if (isOpen) validate().catch(() => undefined);
  }, [isOpen, validate]);

  return (
    <div className={cx(s.cartRoot, cart.isOpen && s.cartOpen)} aria-hidden={!cart.isOpen}>
      <div className={s.cartOverlay} onClick={close} />
      <aside ref={panel} className={s.cartPanel} role="dialog" aria-modal="true" aria-label={t("cart.title")} tabIndex={-1}>
        <header className={s.cartHead}>
          <h2 className={s.cartTitle}>
            {t("cart.title")} <span>({cart.count})</span>
          </h2>
          <button type="button" className={s.cartClose} onClick={close} aria-label={t("common.close")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
        </header>

        {cart.notices.length > 0 && (
          <ul className={s.cartNotices} role="status">
            {cart.notices.map((n) => <li key={n.variantId + n.key}>{t(n.key, n.vars)}</li>)}
          </ul>
        )}

        {cart.items.length === 0 ? (
          <div className={s.cartEmpty}>
            <p className={s.cartEmptyTitle}>{t("cart.emptyTitle")}</p>
            <Link href="/#catalog" onClick={close} className={s.cartEmptyLink}>{t("cart.toCatalog")}</Link>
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
                  <span className={s.cartMeta}>{t("filter.size")}: {i.size} · {colourLabel(lang, i.color)}</span>
                  <span className={s.cartMeta}>{t("cart.each", { price: formatMoney(i.price) })}</span>
                  <div className={s.cartRow}>
                    <div className={s.qty}>
                      <button type="button" aria-label={t("common.decrease")} onClick={() => cart.setQuantity(i.variantId, i.quantity - 1)}>−</button>
                      <span aria-live="polite">{i.quantity}</span>
                      <button type="button" aria-label={t("common.increase")} disabled={i.quantity >= i.maxQuantity} onClick={() => cart.setQuantity(i.variantId, i.quantity + 1)}>+</button>
                    </div>
                    <span className={s.cartPrice}>
                      {i.compareAt && <s>{formatMoney(i.compareAt * i.quantity)}</s>}
                      {formatMoney(i.price * i.quantity)}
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
              <span>{t("cart.total")}</span>
              <strong>{formatMoney(cart.subtotal)}</strong>
            </div>
            <WhatsAppOrder />
            <Link href="/cart/" className={s.cartView} onClick={close}>{t("cart.viewBag")}</Link>
          </footer>
        )}
      </aside>
    </div>
  );
}
