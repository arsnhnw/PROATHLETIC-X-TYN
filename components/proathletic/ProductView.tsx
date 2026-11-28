"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { SizeGuide } from "@/components/shared/SizeGuide";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { useVariantSelection } from "@/lib/catalog-logic";
import { getCatalog, getProduct } from "@/lib/data/catalog";
import { discountPercent, formatMoney, isOnSale } from "@/lib/format";
import { pushRecentlyViewed, useLive, useRecentlyViewed } from "@/lib/hooks";
import type { Catalog, Product } from "@/lib/types";
import { PaProductCard } from "./ProductCard";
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
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => pushRecentlyViewed("proathletic", p.slug), [p.slug]);
  useEffect(() => setActive(0), [sel.color]);
  useEffect(() => setQty(1), [sel.variant?.id]);

  const coll = catalog.collections.find((c) => p.collections.includes(c.slug));
  const cat = catalog.categories.find((c) => c.slug === p.category);
  const related = useMemo(() => catalog.products.filter((x) => x.id !== p.id && x.collections.some((c) => p.collections.includes(c))).slice(0, 4), [catalog.products, p]);
  const recent = useRecentlyViewed("proathletic", p.slug, catalog.products);
  const maxQty = Math.min(sel.variant?.stock ?? 0, 10);
  const kind = p.variants.some((v) => v.size.includes("OZ")) ? "gloves" : p.variants.every((v) => v.size === "ONE SIZE") ? "one" : "apparel";
  const img = sel.images[active] ?? sel.images[0];

  function add() {
    if (!sel.size) return setMsg({ ok: false, text: "Select a size first." });
    if (!sel.variant) return setMsg({ ok: false, text: "This combination is unavailable." });
    const r = cart.add(p, sel.variant, qty);
    setMsg(r.ok ? { ok: true, text: "Added to bag." } : { ok: false, text: r.message ?? "Could not add." });
  }

  return (
    <article className={s.page}>
      <div className={cx("pa-container", s.layout)}>
        <div className={s.gallery}>
          <div className={s.thumbs} role="tablist" aria-label="Product images">
            {sel.images.map((im, i) => (
              <button key={im.id} type="button" role="tab" aria-selected={i === active} className={cx(s.thumb, i === active && s.thumbOn)} onClick={() => setActive(i)} aria-label={`Image ${i + 1}`}>
                <Img src={im.url} alt="" />
              </button>
            ))}
          </div>
          <div className={s.main}>
            {img && <Img src={img.url} alt={img.alt || p.name} priority className={s.mainImg} />}
            {sel.images.length > 1 && (
              <div className={s.nav}>
                <button type="button" aria-label="Previous image" onClick={() => setActive((a) => (a - 1 + sel.images.length) % sel.images.length)}>←</button>
                <span>{String(active + 1).padStart(2, "0")} / {String(sel.images.length).padStart(2, "0")}</span>
                <button type="button" aria-label="Next image" onClick={() => setActive((a) => (a + 1) % sel.images.length)}>→</button>
              </div>
            )}
            {p.is_limited && <span className={s.limited}>Limited release</span>}
          </div>
        </div>

        <div className={s.info}>
          <nav className={s.crumbs} aria-label="Breadcrumb">
            <Link href="/proathletic/">Home</Link> / {cat ? <Link href={`/proathletic/categories/${cat.slug}/`}>{cat.name}</Link> : "Shop"}
          </nav>
          {coll && <Link href={`/proathletic/collections/${coll.slug}/`} className={s.coll}>{coll.name} <span>/ {coll.subtitle}</span></Link>}
          <h1 className={cx("pa-display", s.name)}>{p.name}</h1>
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
          {p.short_description && <p className={s.short}>{p.short_description}</p>}

          <div className={s.block}>
            <p className={s.label}>Colour: <b>{sel.color}</b></p>
            <div className={s.colors}>
              {sel.colors.map((c) => (
                <button key={c.name} type="button" aria-pressed={sel.color === c.name} aria-label={`${c.name}${c.inStock ? "" : " (sold out)"}`} title={c.name} className={cx(s.color, sel.color === c.name && s.colorOn, !c.inStock && s.colorOut)} onClick={() => { sel.setColor(c.name); setMsg(null); }}>
                  <i style={{ background: c.hex ?? "#888" }} />
                </button>
              ))}
            </div>
          </div>

          <div className={s.block}>
            <div className={s.labelRow}>
              <p className={s.label}>Size{sel.size ? <>: <b>{sel.size}</b></> : ""}</p>
              {kind !== "one" && <button type="button" onClick={() => setGuide(true)} className={s.guide}>Size guide</button>}
            </div>
            <div className={s.sizes}>
              {sel.sizes.map((sz) => {
                const st = sel.sizeStock(sz);
                return (
                  <button key={sz} type="button" disabled={st <= 0} aria-pressed={sel.size === sz} className={cx(s.size, sel.size === sz && s.sizeOn)} onClick={() => { sel.setSize(sz); setMsg(null); }}>
                    {sz}
                    {st > 0 && st <= 3 && <em>{st} left</em>}
                  </button>
                );
              })}
            </div>
            <p className={cx(s.stock, s[`st_${sel.stockLabel.tone}`])} aria-live="polite">{sel.stockLabel.text}</p>
          </div>

          {!p.is_published ? <p className={s.err}>This product is no longer available.</p> : <>
          <div className={s.buy}>
            <div className={s.qty}>
              <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)}>−</button>
              <span>{qty}</span>
              <button type="button" aria-label="Increase quantity" disabled={!sel.variant || qty >= maxQty} onClick={() => setQty((q) => q + 1)}>+</button>
            </div>
            <button type="button" className={cx("pa-btn", s.add)} onClick={add} disabled={!!sel.variant && sel.variant.stock <= 0}>
              {sel.variant && sel.variant.stock <= 0 ? "Sold out" : "Add to bag"}
            </button>
          </div>
          {msg && <p className={msg.ok ? s.ok : s.err} role="status">{msg.text} {msg.ok && <Link href="/checkout/">Checkout →</Link>}</p>}
          </>}

          {Object.keys(p.specs).length > 0 && (
            <dl className={s.specs}>
              {Object.entries(p.specs).map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
              <div><dt>SKU</dt><dd className="pa-mono">{sel.variant?.sku ?? "—"}</dd></div>
            </dl>
          )}

          <div className={s.acc}>
            <details open><summary>Overview</summary><p>{p.description}</p></details>
            {p.details.length > 0 && <details><summary>Features</summary><ul>{p.details.map((d) => <li key={d}>{d}</li>)}</ul></details>}
            <details><summary>Delivery & returns</summary><p>Free delivery over 30 000 ₸, otherwise 2 000 ₸. Almaty & Astana 1–2 days, rest of Kazakhstan 2–5 days. 30-day returns on unworn kit — <Link href="/returns/">details</Link>.</p></details>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className={cx("pa-container", s.more)}>
          <h2 className="pa-display">Complete your kit</h2>
          <div className={s.grid}>{related.map((x) => <PaProductCard key={x.id} product={x} categories={catalog.categories} />)}</div>
        </section>
      )}
      {recent.length > 0 && (
        <section className={cx("pa-container", s.more)}>
          <h2 className="pa-display">Recently viewed</h2>
          <div className={s.grid}>{recent.map((x) => <PaProductCard key={x.id} product={x} categories={catalog.categories} />)}</div>
        </section>
      )}
      <SizeGuide open={guide} onClose={() => setGuide(false)} styles={o} kind={kind} fitNote="Athletic fit: true to size. Compression pieces: size down for a tighter feel." />
    </article>
  );
}
