"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { discountPercent, effectivePrice, formatMoney, imagesForColor, isOnSale, totalStock, uniqueColors, uniqueSizes } from "@/lib/format";
import { colourLabel, loc, useI18n } from "@/lib/i18n";
import type { Category, Product } from "@/lib/types";
import s from "@/styles/proathletic/product-card.module.css";

export function PaProductCard({ product: p, categories, priority }: { product: Product; categories?: Category[]; priority?: boolean }) {
  const cart = useCart();
  const { t, lang } = useI18n();
  const name = loc(p, "name", lang);
  const colors = uniqueColors(p);
  const [color, setColor] = useState(colors.find((c) => c.inStock)?.name ?? colors[0]?.name);
  const [picker, setPicker] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const imgs = imagesForColor(p, color);
  const sizes = uniqueSizes(p);
  const soldOut = totalStock(p) === 0;
  const href = `/proathletic/products/${p.slug}/`;
  const catObj = categories?.find((c) => c.slug === p.category);
  const cat = catObj ? loc(catObj, "name", lang) : undefined;

  function quickAdd(size: string) {
    const v = p.variants.find((x) => x.color === color && x.size === size && x.is_active);
    if (!v) return;
    const r = cart.add(p, v, 1);
    if (r.ok) setPicker(false);
    else {
      setMsg(t(r.key ?? "cart.err.unavailable", r.vars));
      setTimeout(() => setMsg(null), 2200);
    }
  }

  return (
    <article className={s.card}>
      <div className={s.media}>
        <Link prefetch={false} href={href} className={s.imgLink} aria-label={name}>
          <Img src={imgs[0]?.url} alt={imgs[0]?.alt || name} className={s.img} priority={priority} />
          {imgs[1] && <Img src={imgs[1].url} alt="" aria-hidden className={cx(s.img, s.hover)} />}
        </Link>
        <div className={s.tags}>
          {soldOut && <span className={s.tagOut}>{t("badge.soldOut")}</span>}
          {p.is_limited && !soldOut && <span className={s.tagLimited}>{t("badge.limited")}</span>}
          {isOnSale(p) && !soldOut && <span className={s.tagSale}>−{discountPercent(p)}%</span>}
          {p.is_new && <span className={s.tagNew}>{t("badge.new")}</span>}
          {p.is_bestseller && !p.is_new && <span className={s.tagBest}>{t("badge.bestseller")}</span>}
        </div>
        {!soldOut && (
          <button type="button" className={cx(s.plus, picker && s.plusOn)} aria-label={picker ? t("common.close") : `${t("card.quickAdd")}: ${name}`} aria-expanded={picker} onClick={() => setPicker((v) => !v)}>
            <svg viewBox="0 0 20 20" aria-hidden><path d="M10 3v14M3 10h14" /></svg>
          </button>
        )}
        <div className={cx(s.picker, picker && s.pickerOn)} inert={!picker}>
          {msg ? <p className={s.pickerMsg}>{msg}</p> : <p className={s.pickerLabel}>{t("card.selectSize")} · {color ? colourLabel(lang, color) : ""}</p>}
          <div className={s.pickerSizes}>
            {sizes.map((sz) => {
              const v = p.variants.find((x) => x.color === color && x.size === sz);
              return (
                <button key={sz} type="button" disabled={!v || v.stock <= 0} onClick={() => quickAdd(sz)}>{sz}</button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={s.info}>
        <div className={s.row}>
          <Link prefetch={false} href={href} className={s.name}>{name}</Link>
          <p className={s.price}>
            {isOnSale(p) ? <><span className={s.sale}>{formatMoney(effectivePrice(p), p.currency)}</span><s>{formatMoney(p.price, p.currency)}</s></> : formatMoney(p.price, p.currency)}
          </p>
        </div>
        <div className={s.row}>
          <span className={s.meta}>{cat ?? p.collections[0]?.replace(/-/g, " ")}{colors.length > 1 ? ` · ${t("card.colours", { n: colors.length })}` : ""}</span>
          <div className={s.swatches}>
            {colors.slice(0, 5).map((c) => (
              <button key={c.name} type="button" title={colourLabel(lang, c.name)} aria-label={colourLabel(lang, c.name)} aria-pressed={c.name === color} className={cx(s.swatch, c.name === color && s.swatchOn)} style={{ background: c.hex ?? "#888" }} onClick={() => setColor(c.name)} />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
