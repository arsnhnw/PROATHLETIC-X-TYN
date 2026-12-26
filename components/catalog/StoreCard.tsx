"use client";

import Link from "next/link";
import { useState } from "react";
import { PaLogo } from "@/components/proathletic/Logo";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { TynLogo } from "@/components/tyn/Logo";
import { useCart } from "@/lib/cart/CartContext";
import { effectivePrice, formatMoney, imagesForColor, isOnSale, totalStock, uniqueColors, uniqueSizes } from "@/lib/format";
import { colourLabel, loc, useI18n } from "@/lib/i18n";
import type { Product } from "@/lib/types";
import s from "@/styles/store/card.module.css";

/** Photo, brand, name, price and sizes. A size button puts that size of the shown colour in the bag. */
export function StoreCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  const cart = useCart();
  const { t, lang } = useI18n();
  const [msg, setMsg] = useState<string | null>(null);
  const name = loc(p, "name", lang);
  const colors = uniqueColors(p);
  const color = (colors.find((c) => c.inStock) ?? colors[0])?.name;
  const [img, second] = imagesForColor(p, color);
  const soldOut = totalStock(p) === 0;
  const href = `/${p.brand}/products/${p.slug}/`;

  function add(size: string) {
    const v = p.variants.find((x) => x.is_active && x.color === color && x.size === size);
    if (!v) return;
    const r = cart.add(p, v, 1);
    setMsg(r.ok ? null : t(r.key ?? "cart.err.unavailable", r.vars));
  }

  return (
    <article className={cx(s.card, p.brand === "tyn" ? s.tyn : s.pa)}>
      <Link prefetch={false} href={href} className={s.media} tabIndex={-1} aria-hidden>
        <Img src={img?.url} alt="" className={s.img} priority={priority} />
        {second && <Img src={second.url} alt="" className={cx(s.img, s.second)} />}
        {soldOut && <span className={s.out}>{t("badge.soldOut")}</span>}
      </Link>
      <div className={s.info}>
        <span className={s.brand}>{p.brand === "tyn" ? <TynLogo className={s.tynLogo} /> : <PaLogo className={s.paLogo} />}</span>
        <h3 className={s.name}><Link prefetch={false} href={href}>{name}</Link></h3>
        <p className={s.price}>
          {formatMoney(effectivePrice(p), p.currency)} {isOnSale(p) && <s>{formatMoney(p.price, p.currency)}</s>}
        </p>
        <ul className={s.sizes} aria-label={t("filter.size")}>
          {uniqueSizes(p).map((sz) => {
            const v = p.variants.find((x) => x.is_active && x.color === color && x.size === sz);
            const label = t("card.addSize", { name: color ? `${name} (${colourLabel(lang, color)})` : name, size: sz });
            return (
              <li key={sz}>
                <button type="button" disabled={!v || v.stock <= 0} onClick={() => add(sz)} aria-label={label} title={label}>{sz}</button>
              </li>
            );
          })}
        </ul>
        {msg && <p className={s.msg} role="status">{msg}</p>}
      </div>
    </article>
  );
}
