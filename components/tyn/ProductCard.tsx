"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { discountPercent, effectivePrice, formatMoney, imagesForColor, isOnSale, totalStock, uniqueColors, uniqueSizes } from "@/lib/format";
import type { Product } from "@/lib/types";
import s from "@/styles/tyn/product-card.module.css";

export function TynProductCard({ product: p, priority }: { product: Product; priority?: boolean }) {
  const cart = useCart();
  const colors = uniqueColors(p);
  const [color, setColor] = useState(colors.find((c) => c.inStock)?.name ?? colors[0]?.name);
  const [msg, setMsg] = useState<string | null>(null);
  const imgs = imagesForColor(p, color);
  const sizes = uniqueSizes(p);
  const soldOut = totalStock(p) === 0;
  const href = `/tyn/products/${p.slug}/`;

  function quickAdd(size: string) {
    const v = p.variants.find((x) => x.color === color && x.size === size && x.is_active);
    if (!v) return;
    const r = cart.add(p, v, 1);
    if (!r.ok) {
      setMsg(r.message ?? "Unavailable");
      setTimeout(() => setMsg(null), 2200);
    }
  }

  return (
    <article className={s.card}>
      <div className={s.media}>
        <Link prefetch={false} href={href} className={s.imgLink} aria-label={p.name}>
          <Img src={imgs[0]?.url} alt={imgs[0]?.alt || p.name} className={s.img} priority={priority} />
          {imgs[1] && <Img src={imgs[1].url} alt="" className={cx(s.img, s.hover)} aria-hidden />}
        </Link>
        <div className={s.badges}>
          {soldOut && <span className={s.badgeOut}>Sold out</span>}
          {!soldOut && isOnSale(p) && <span className={s.badgeSale}>−{discountPercent(p)}%</span>}
          {p.is_new && <span className={s.badgeNew}>Жаңа · New</span>}
          {p.is_bestseller && !p.is_new && <span className={s.badgeBest}>Bestseller</span>}
        </div>
        {!soldOut && (
          <div className={s.quick}>
            {msg ? (
              <p className={s.quickMsg}>{msg}</p>
            ) : (
              <>
                <p className={s.quickLabel}>Quick add{color ? ` · ${color}` : ""}</p>
                <div className={s.quickSizes}>
                  {sizes.map((sz) => {
                    const v = p.variants.find((x) => x.color === color && x.size === sz);
                    const out = !v || v.stock <= 0;
                    return (
                      <button key={sz} type="button" disabled={out} onClick={() => quickAdd(sz)} aria-label={`Add ${p.name} size ${sz} to bag`}>
                        {sz === "ONE SIZE" ? "Add to bag" : sz}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <div className={s.info}>
        <Link prefetch={false} href={href} className={s.name}>{p.name}</Link>
        <p className={s.price}>
          {isOnSale(p) ? (
            <>
              <span className={s.sale}>{formatMoney(effectivePrice(p), p.currency)}</span>
              <s>{formatMoney(p.price, p.currency)}</s>
            </>
          ) : (
            formatMoney(p.price, p.currency)
          )}
        </p>
        {colors.length > 1 && (
          <div className={s.swatches} role="radiogroup" aria-label="Colour">
            {colors.slice(0, 6).map((c) => (
              <button
                key={c.name}
                type="button"
                role="radio"
                aria-checked={c.name === color}
                title={c.name}
                aria-label={c.name}
                className={cx(s.swatch, c.name === color && s.swatchOn, !c.inStock && s.swatchOut)}
                style={{ background: c.hex ?? "#ccc" }}
                onClick={() => setColor(c.name)}
              />
            ))}
            {colors.length > 6 && <span className={s.more}>+{colors.length - 6}</span>}
          </div>
        )}
      </div>
    </article>
  );
}
