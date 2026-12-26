"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Img } from "@/components/shared/Img";
import { SizeGuide } from "@/components/shared/SizeGuide";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { useVariantSelection } from "@/lib/catalog-logic";
import { getCatalog, getProduct } from "@/lib/data/catalog";
import { discountPercent, formatMoney, isOnSale } from "@/lib/format";
import { useLive } from "@/lib/hooks";
import { colourLabel, loc, locList, useI18n } from "@/lib/i18n";
import type { Catalog, Product } from "@/lib/types";
import o from "@/styles/proathletic/overlays.module.css";
import s from "@/styles/proathletic/product.module.css";

export function PaProductView({ product: p0, catalog: c0 }: { product: Product; catalog: Catalog }) {
  const { data: product } = useLive(p0, async () => (await getProduct("proathletic", p0.slug)) ?? { ...p0, is_published: false }, [p0.slug]);
  const { data: catalog } = useLive(c0, () => getCatalog("proathletic"));
  return <Inner key={product.id + product.variants.length} product={product} catalog={catalog} />;
}

function Inner({ product: p, catalog }: { product: Product; catalog: Catalog }) {
  const sel = useVariantSelection(p);
  const cart = useCart();
  const { t, lang } = useI18n();
  const name = loc(p, "name", lang);
  const details = locList(p, "details", lang);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setActive(0), [sel.color]);
  useEffect(() => setQty(1), [sel.variant?.id]);

  const coll = catalog.collections.find((c) => p.collections.includes(c.slug));
  const cat = catalog.categories.find((c) => c.slug === p.category);
  const maxQty = Math.min(sel.variant?.stock ?? 0, 10);
  const kind = p.variants.some((v) => v.size.includes("OZ")) ? "gloves" : p.variants.every((v) => v.size === "ONE SIZE") ? "one" : "apparel";
  const img = sel.images[active] ?? sel.images[0];

  function add() {
    if (!sel.size) return setMsg({ ok: false, text: t("pdp.selectSize") });
    if (!sel.variant) return setMsg({ ok: false, text: t("pdp.unavailableCombo") });
    const r = cart.add(p, sel.variant, qty);
    setMsg(r.ok ? { ok: true, text: t("pdp.added") } : { ok: false, text: t(r.key ?? "cart.err.unavailable", r.vars) });
  }

  return (
    <article className={s.page}>
      <div className={cx("pa-container", s.layout)}>
        <div className={s.gallery}>
          <div className={s.thumbs} role="tablist" aria-label={t("pdp.images")}>
            {sel.images.map((im, i) => (
              <button key={im.id} type="button" role="tab" aria-selected={i === active} className={cx(s.thumb, i === active && s.thumbOn)} onClick={() => setActive(i)} aria-label={`${t("pdp.image")} ${i + 1}`}>
                <Img src={im.url} alt="" />
              </button>
            ))}
          </div>
          <div className={s.main}>
            {img && <Img src={img.url} alt={img.alt || name} priority className={s.mainImg} />}
            {sel.images.length > 1 && (
              <div className={s.nav}>
                <button type="button" aria-label={t("common.prev")} onClick={() => setActive((a) => (a - 1 + sel.images.length) % sel.images.length)}>←</button>
                <span>{String(active + 1).padStart(2, "0")} / {String(sel.images.length).padStart(2, "0")}</span>
                <button type="button" aria-label={t("common.next")} onClick={() => setActive((a) => (a + 1) % sel.images.length)}>→</button>
              </div>
            )}
            {p.is_limited && <span className={s.limited}>{t("pa.limitedRelease")}</span>}
          </div>
        </div>

        <div className={s.info}>
          <nav className={s.crumbs} aria-label={t("common.breadcrumb")}>
            <Link href="/#catalog">{t("nav.catalog")}</Link> / <Link href="/?view=proathletic#catalog">PROATHLETIC</Link>{cat && <> / <Link href={`/?view=proathletic&category=${cat.slug}#catalog`}>{loc(cat, "name", lang)}</Link></>}
          </nav>
          {coll && <Link href={`/?view=proathletic&collection=${coll.slug}#catalog`} className={s.coll}>{loc(coll, "name", lang)} <span>/ {loc(coll, "subtitle", lang)}</span></Link>}
          <h1 className={cx("pa-display", s.name)}>{name}</h1>
          <div className={s.priceRow}>
            {isOnSale(p) ? (
              <>
                <span className={s.sale}>{formatMoney(sel.price, p.currency)}</span>
                <s>{formatMoney(p.price, p.currency)}</s>
                <span className={s.off}>−{discountPercent(p)}%</span>
              </>
            ) : (
              <span className={s.price}>{formatMoney(sel.price, p.currency)}</span>
            )}
          </div>
          {p.short_description && <p className={s.short}>{loc(p, "short_description", lang)}</p>}

          <div className={s.block}>
            <p className={s.label}>{t("filter.colour")}: <b>{sel.color ? colourLabel(lang, sel.color) : ""}</b></p>
            <div className={s.colors}>
              {sel.colors.map((c) => (
                <button key={c.name} type="button" aria-pressed={sel.color === c.name} aria-label={`${colourLabel(lang, c.name)}${c.inStock ? "" : ` (${t("badge.soldOut")})`}`} title={colourLabel(lang, c.name)} className={cx(s.color, sel.color === c.name && s.colorOn, !c.inStock && s.colorOut)} onClick={() => { sel.setColor(c.name); setMsg(null); }}>
                  <i style={{ background: c.hex ?? "#888" }} />
                </button>
              ))}
            </div>
          </div>

          <div className={s.block}>
            <div className={s.labelRow}>
              <p className={s.label}>{t("filter.size")}{sel.size ? <>: <b>{sel.size}</b></> : ""}</p>
              {kind !== "one" && <button type="button" onClick={() => setGuide(true)} className={s.guide}>{t("size.guide")}</button>}
            </div>
            <div className={s.sizes}>
              {sel.sizes.map((sz) => {
                const st = sel.sizeStock(sz);
                return (
                  <button key={sz} type="button" disabled={st <= 0} aria-pressed={sel.size === sz} className={cx(s.size, sel.size === sz && s.sizeOn)} onClick={() => { sel.setSize(sz); setMsg(null); }}>
                    {sz}
                    {st > 0 && st <= 3 && <em>{t("pa.left", { n: st })}</em>}
                  </button>
                );
              })}
            </div>
            <p className={cx(s.stock, s[`st_${sel.stockLabel.tone}`])} aria-live="polite">{t(sel.stockLabel.key, { n: sel.stockLabel.n ?? 0 })}</p>
          </div>

          {!p.is_published ? <p className={s.err}>{t("pdp.noLonger")}</p> : <>
          <div className={s.buy}>
            <div className={s.qty}>
              <button type="button" aria-label={t("common.decrease")} disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>−</button>
              <span>{qty}</span>
              <button type="button" aria-label={t("common.increase")} disabled={!sel.variant || qty >= maxQty} onClick={() => setQty((q) => q + 1)}>+</button>
            </div>
            <button type="button" className={cx("pa-btn", s.add)} onClick={add} disabled={!!sel.variant && sel.variant.stock <= 0}>
              {sel.variant && sel.variant.stock <= 0 ? t("badge.soldOut") : t("pdp.addToBag")}
            </button>
          </div>
          {msg && <p className={msg.ok ? s.ok : s.err} role="status">{msg.text} {msg.ok && <Link href="/cart/">{t("cart.viewBag")} →</Link>}</p>}
          </>}

          {Object.keys(p.specs).length > 0 && (
            <dl className={s.specs}>
              {Object.entries(p.specs).map(([k, v]) => (
                <div key={k}><dt>{t(`spec.${k}`) === `spec.${k}` ? k : t(`spec.${k}`)}</dt><dd>{v}</dd></div>
              ))}
              <div><dt>SKU</dt><dd className="pa-mono">{sel.variant?.sku ?? "—"}</dd></div>
            </dl>
          )}

          <div className={s.acc}>
            <details open><summary>{t("pa.overview")}</summary><p>{loc(p, "description", lang)}</p></details>
            {details.length > 0 && <details><summary>{t("pa.features")}</summary><ul>{details.map((d) => <li key={d}>{d}</li>)}</ul></details>}
            <details><summary>{t("pdp.deliveryReturns")}</summary><p>{t("pa.pdp.deliveryText")} <Link href="/returns/">{t("common.details")}</Link>.</p></details>
          </div>
        </div>
      </div>

      <SizeGuide open={guide} onClose={() => setGuide(false)} styles={o} kind={kind} fitNote="pa.size.note" />
    </article>
  );
}
