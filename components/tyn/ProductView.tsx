"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Img } from "@/components/shared/Img";
import { SizeGuide } from "@/components/shared/SizeGuide";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { useVariantSelection } from "@/lib/catalog-logic";
import { getCatalog, getProduct } from "@/lib/data/catalog";
import { discountPercent, formatMoney, isOnSale } from "@/lib/format";
import { pushRecentlyViewed, useLive, useRecentlyViewed } from "@/lib/hooks";
import { colourLabel, loc, locList, useI18n } from "@/lib/i18n";
import type { Catalog, Product } from "@/lib/types";
import { OrnamentDivider, QoshqarMuiz, TumarBorder } from "./Ornaments";
import { TynProductCard } from "./ProductCard";
import o from "@/styles/tyn/overlays.module.css";
import s from "@/styles/tyn/product.module.css";

export function TynProductView({ product: p0, catalog: c0 }: { product: Product; catalog: Catalog }) {
  const { data: product } = useLive(p0, async () => (await getProduct("tyn", p0.slug)) ?? { ...p0, is_published: false }, [p0.slug]);
  const { data: catalog } = useLive(c0, () => getCatalog("tyn"));
  const unavailable = !product.is_published;
  return <Inner key={product.id + product.variants.length} product={product} catalog={catalog} unavailable={unavailable} />;
}

function Inner({ product: p, catalog, unavailable }: { product: Product; catalog: Catalog; unavailable: boolean }) {
  const sel = useVariantSelection(p);
  const cart = useCart();
  const { t, lang } = useI18n();
  const name = loc(p, "name", lang);
  const details = locList(p, "details", lang);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [slide, setSlide] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => pushRecentlyViewed("tyn", p.slug), [p.slug]);
  useEffect(() => setQty(1), [sel.variant?.id]);

  const collection = catalog.collections.find((c) => p.collections.includes(c.slug));
  const category = catalog.categories.find((c) => c.slug === p.category);
  const related = useMemo(
    () =>
      catalog.products
        .filter((x) => x.id !== p.id && (x.collections.some((c) => p.collections.includes(c)) || x.category === p.category))
        .slice(0, 4),
    [catalog.products, p],
  );
  const recent = useRecentlyViewed("tyn", p.slug, catalog.products);
  const maxQty = Math.min(sel.variant?.stock ?? 0, 10);
  const kind = p.variants.some((v) => v.size.includes("OZ")) ? "gloves" : p.variants.every((v) => v.size === "ONE SIZE") ? "one" : "apparel";

  function add() {
    if (!sel.size) {
      setMsg({ tone: "err", text: t("pdp.selectSize") });
      return;
    }
    if (!sel.variant) {
      setMsg({ tone: "err", text: t("pdp.unavailableCombo") });
      return;
    }
    const r = cart.add(p, sel.variant, qty);
    setMsg(r.ok ? { tone: "ok", text: t("pdp.added") } : { tone: "err", text: t(r.key ?? "cart.err.unavailable", r.vars) });
  }

  const onScroll = () => {
    const el = track.current;
    if (el) setSlide(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <article className={s.page}>
      <div className={cx("tyn-container", s.layout)}>
        {/* ---- gallery ---- */}
        <div className={s.gallery}>
          <div className={s.galleryTrack} ref={track} onScroll={onScroll}>
            {sel.images.map((im, i) => (
              <figure key={im.id} className={cx(s.shot, i === 0 && s.shotLead)}>
                <Img src={im.url} alt={im.alt || `${name} ${i + 1}`} priority={i === 0} />
              </figure>
            ))}
            {sel.images.length === 0 && <div className={s.shot} aria-label={t("pdp.noImage")} />}
          </div>
          {sel.images.length > 1 && (
            <div className={s.dots} aria-hidden>
              {sel.images.map((im, i) => <span key={im.id} className={cx(i === slide && s.dotOn)} />)}
            </div>
          )}
        </div>

        {/* ---- buy box ---- */}
        <div className={s.info}>
          <div className={s.sticky}>
            <nav className={s.crumbs} aria-label={t("common.breadcrumb")}>
              <Link href="/tyn/">TYN</Link> / <Link href="/tyn/shop/">{t("nav.shop")}</Link>
              {category && <> / <Link href={`/tyn/categories/${category.slug}/`}>{loc(category, "name", lang)}</Link></>}
            </nav>
            {collection && (
              <Link href={`/tyn/collections/${collection.slug}/`} className={s.collection}>
                <QoshqarMuiz className={s.collectionIcon} /> {loc(collection, "name", lang)} · {loc(collection, "subtitle", lang)}
              </Link>
            )}
            <h1 className={cx("tyn-display", s.name)}>{name}</h1>
            <p className={s.price}>
              {isOnSale(p) ? (
                <>
                  <span className={s.salePrice}>{formatMoney(sel.price, p.currency)}</span>
                  <s>{formatMoney(p.price, p.currency)}</s>
                  <span className={s.saleTag}>−{discountPercent(p)}%</span>
                </>
              ) : (
                formatMoney(sel.price, p.currency)
              )}
            </p>
            {p.short_description && <p className={s.short}>{loc(p, "short_description", lang)}</p>}

            {unavailable ? (
              <p className={s.unavailable}>{t("pdp.noLonger")}</p>
            ) : (
              <>
                <div className={s.option}>
                  <p className={s.optionLabel}>{t("filter.colour")} — <b>{sel.color ? colourLabel(lang, sel.color) : ""}</b></p>
                  <div className={s.colors} role="radiogroup" aria-label={t("filter.colour")}>
                    {sel.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        role="radio"
                        aria-checked={sel.color === c.name}
                        aria-label={`${colourLabel(lang, c.name)}${c.inStock ? "" : ` (${t("badge.soldOut")})`}`}
                        title={colourLabel(lang, c.name)}
                        className={cx(s.color, sel.color === c.name && s.colorOn, !c.inStock && s.colorOut)}
                        onClick={() => {
                          sel.setColor(c.name);
                          setMsg(null);
                        }}
                      >
                        <i style={{ background: c.hex ?? "#ccc" }} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className={s.option}>
                  <div className={s.optionRow}>
                    <p className={s.optionLabel}>{t("filter.size")}{sel.size ? <> — <b>{sel.size}</b></> : ""}</p>
                    {kind !== "one" && <button type="button" className={s.guideBtn} onClick={() => setGuide(true)}>{t("size.guide")}</button>}
                  </div>
                  <div className={s.sizes} role="radiogroup" aria-label={t("filter.size")}>
                    {sel.sizes.map((sz) => {
                      const st = sel.sizeStock(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          role="radio"
                          aria-checked={sel.size === sz}
                          disabled={st <= 0}
                          aria-label={`${sz}${st <= 0 ? ` — ${t("badge.soldOut")}` : st <= 3 ? ` — ${t("stock.low", { n: st })}` : ""}`}
                          className={cx(s.size, sel.size === sz && s.sizeOn)}
                          onClick={() => {
                            sel.setSize(sz);
                            setMsg(null);
                          }}
                        >
                          {sz}
                          {st > 0 && st <= 3 && <em />}
                        </button>
                      );
                    })}
                  </div>
                  <p className={cx(s.stock, s[`stock_${sel.stockLabel.tone}`])} aria-live="polite">{t(sel.stockLabel.key, { n: sel.stockLabel.n ?? 0 })}</p>
                </div>

                <div className={s.buy}>
                  <div className={s.qty}>
                    <button type="button" aria-label={t("common.decrease")} onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>−</button>
                    <span aria-live="polite">{qty}</span>
                    <button type="button" aria-label={t("common.increase")} onClick={() => setQty((q) => Math.min(maxQty || 1, q + 1))} disabled={!sel.variant || qty >= maxQty}>+</button>
                  </div>
                  <button type="button" className={cx("tyn-btn", s.addBtn)} onClick={add} disabled={!!sel.variant && sel.variant.stock <= 0}>
                    {sel.variant && sel.variant.stock <= 0 ? t("badge.soldOut") : `${t("pdp.addToBag")} — ${formatMoney(sel.price * qty, p.currency)}`}
                  </button>
                </div>
                {msg && (
                  <p className={cx(s.msg, msg.tone === "ok" ? s.msgOk : s.msgErr)} role="status">
                    {msg.text} {msg.tone === "ok" && <Link href="/checkout/">{t("cart.checkout")} →</Link>}
                  </p>
                )}
              </>
            )}

            <ul className={s.perks}>
              <li>{t("pdp.perk.delivery")}</li>
              <li>{t("tyn.pdp.perk.returns")}</li>
              <li>{t("tyn.val1.t")}</li>
            </ul>

            <div className={s.accordions}>
              <details open>
                <summary>{t("pdp.description")}</summary>
                <p>{loc(p, "description", lang)}</p>
              </details>
              {details.length > 0 && (
                <details>
                  <summary>{t("pdp.detailsCare")}</summary>
                  <ul>{details.map((d) => <li key={d}>{d}</li>)}</ul>
                  <p className={s.care}>{t("pdp.care")}</p>
                </details>
              )}
              <details>
                <summary>{t("pdp.deliveryReturns")}</summary>
                <p>{t("tyn.pdp.deliveryText")} <Link href="/returns/">{t("pdp.returnsPolicy")}</Link>.</p>
              </details>
              <details>
                <summary>SKU</summary>
                <p>{sel.variant?.sku ?? t("pdp.skuHint")}</p>
              </details>
            </div>
          </div>
        </div>
      </div>

      <TumarBorder className={s.tumar} />

      {related.length > 0 && (
        <section className={cx("tyn-container", s.more)}>
          <OrnamentDivider className={s.divider} label={t("pdp.completeLook")} />
          <div className={s.grid}>{related.map((x) => <TynProductCard key={x.id} product={x} />)}</div>
        </section>
      )}
      {recent.length > 0 && (
        <section className={cx("tyn-container", s.more)}>
          <OrnamentDivider className={s.divider} label={t("pdp.recent")} />
          <div className={s.grid}>{recent.map((x) => <TynProductCard key={x.id} product={x} />)}</div>
        </section>
      )}

      <SizeGuide open={guide} onClose={() => setGuide(false)} styles={o} kind={kind} fitNote="tyn.size.note" />
    </article>
  );
}
