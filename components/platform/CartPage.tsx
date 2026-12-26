"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Img } from "@/components/shared/Img";
import { useCart } from "@/lib/cart/CartContext";
import { formatMoney } from "@/lib/format";
import { colourLabel, useI18n } from "@/lib/i18n";
import { cardPaymentsEnabled } from "@/lib/checkout";
import { siteWhatsAppNumber } from "@/lib/whatsapp";
import { useSite } from "./SiteContext";
import { WhatsAppOrder } from "./WhatsAppOrder";
import s from "@/styles/shared/commerce.module.css";

export function CartPage() {
  const cart = useCart();
  const { t, lang } = useI18n();
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const site = useSite();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!cart.ready || cart.items.length === 0) return;
    setChecking(true);
    cart
      .validate()
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : t("cart.verifyError")))
      .finally(() => setChecking(false));
    // validate once when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready]);

  if (!cart.ready) return <p className={s.muted}>{t("common.loading")}</p>;

  if (cart.items.length === 0)
    return (
      <div className={s.emptyState}>
        <h1>{t("cart.emptyTitle")}</h1>
        <Link href="/#catalog" className={s.primary}>{t("cart.toCatalog")}</Link>
      </div>
    );

  const groups = (["tyn", "proathletic"] as const).map((b) => ({ brand: b, items: cart.items.filter((i) => i.brand === b) })).filter((g) => g.items.length);

  return (
    <div className={s.twoCol}>
      <section>
        <h1 className={s.h1}>{t("cart.title")} <span>({cart.count})</span></h1>
        {checking && <p className={s.muted}>{t("cart.checking")}</p>}
        {err && <p className={s.error}>{err}</p>}
        {cart.notices.length > 0 && (
          <ul className={s.notices} role="status">
            {cart.notices.map((n) => <li key={n.variantId + n.key}>{t(n.key, n.vars)}</li>)}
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
                    <span className={s.muted}>{t("filter.size")}: {i.size} · {colourLabel(lang, i.color)} · SKU {i.sku}</span>
                    <span className={s.muted}>{t("cart.each", { price: formatMoney(i.price) })}{i.maxQuantity <= 3 ? ` · ${t("stock.low", { n: i.maxQuantity })}` : ""}</span>
                    <button type="button" className={s.linkBtn} onClick={() => cart.remove(i.variantId)}>{t("common.remove")}</button>
                  </div>
                  <div className={s.qty}>
                    <button type="button" aria-label={t("common.decrease")} onClick={() => cart.setQuantity(i.variantId, i.quantity - 1)}>−</button>
                    <span>{i.quantity}</span>
                    <button type="button" aria-label={t("common.increase")} disabled={i.quantity >= i.maxQuantity} onClick={() => cart.setQuantity(i.variantId, i.quantity + 1)}>+</button>
                  </div>
                  <strong className={s.lineTotal}>{formatMoney(i.price * i.quantity)}</strong>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <aside className={s.summary}>
        <h2>{t("cart.summary")}</h2>
        <dl>
          <div className={s.total}><dt>{t("cart.total")}</dt><dd>{formatMoney(cart.subtotal)}</dd></div>
        </dl>
        <div className={s.waFields}>
          <label>{t("order.nameOptional")}<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} /></label>
          <label>{t("order.phoneOptional")}<input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" maxLength={40} /></label>
        </div>
        <WhatsAppOrder name={name} phone={phone} />
        {(cardPaymentsEnabled || !siteWhatsAppNumber(site)) && <Link href="/checkout/" className={s.primary}>{t("cart.checkout")}</Link>}
      </aside>
    </div>
  );
}
