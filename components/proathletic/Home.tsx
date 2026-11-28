"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import type { Banner, BrandContent, Catalog, Product } from "@/lib/types";
import { PaProductCard } from "./ProductCard";
import s from "@/styles/proathletic/home.module.css";

export function PaHome({ catalog: c0, content: k0 }: { catalog: Catalog; content: BrandContent }) {
  const { data: catalog } = useLive(c0, () => getCatalog("proathletic"));
  const { data: content } = useLive(k0, () => getBrandContent("proathletic"));
  const sec = content.settings.sections;
  const by = (p: Banner["placement"]) => content.banners.filter((b) => b.placement === p);
  const newIn = catalog.products.filter((p) => p.is_new);
  const best = catalog.products.filter((p) => p.is_bestseller);

  return (
    <>
      {sec.hero && by("hero").length > 0 && <Hero banners={by("hero")} />}
      {sec.collections && catalog.collections.length > 0 && <Sports catalog={catalog} />}
      {sec.new_arrivals && newIn.length > 0 && <Rail title="Just dropped" label="New arrivals" href="/proathletic/new-arrivals/" products={newIn} catalog={catalog} />}
      {sec.campaign && by("campaign")[0] && <Limited banner={by("campaign")[0]} catalog={catalog} />}
      {sec.bestsellers && best.length > 0 && <Best products={best} catalog={catalog} />}
      {sec.marquee && <CategoryIndex catalog={catalog} />}
      {sec.promo && by("promo").length > 0 && <Promo banners={by("promo").slice(0, 2)} />}
      <Tech />
      {sec.story && <Statement />}
    </>
  );
}

function Hero({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (banners.length < 2 || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % banners.length), 6500);
    return () => clearTimeout(t);
  }, [i, banners.length, paused]);
  return (
    <section className={s.hero} aria-roledescription="carousel" aria-label="Campaigns" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {banners.map((b, k) => (
        <div key={b.id} className={cx(s.slide, k === i && s.slideOn)} aria-hidden={k !== i} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${banners.length}`}>
          <Img src={b.image_url} alt="" className={s.heroImg} priority={k === 0} />
          <div className={cx("pa-container", s.heroContent)}>
            <p className="pa-label">0{k + 1} / Campaign</p>
            <h1 className={cx("pa-display", s.heroTitle)}>{b.title}</h1>
            {b.subtitle && <p className={s.heroSub}>{b.subtitle}</p>}
            <div className={s.heroCtas}>
              {b.cta_href && <Link href={b.cta_href} className="pa-btn" tabIndex={k === i ? 0 : -1}>{b.cta_label ?? "Shop now"} →</Link>}
              {b.secondary_href && <Link href={b.secondary_href} className="pa-btn pa-btn--outline" tabIndex={k === i ? 0 : -1}>{b.secondary_label}</Link>}
            </div>
          </div>
        </div>
      ))}
      {banners.length > 1 && (
        <div className={cx("pa-container", s.progress)}>
          {banners.map((b, k) => (
            <button key={b.id} type="button" onClick={() => setI(k)} aria-label={`Show slide ${k + 1}: ${b.title}`} aria-current={k === i} className={cx(s.bar, k === i && s.barOn, paused && s.barPaused)}>
              <span />
              <em>{b.title}</em>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function Head({ label, title, href, link = "View all" }: { label: string; title: string; href?: string; link?: string }) {
  return (
    <div className={s.head}>
      <div>
        <p className="pa-label">{label}</p>
        <h2 className={cx("pa-display", s.headTitle)}>{title}</h2>
      </div>
      {href && <Link href={href} className="pa-link">{link} →</Link>}
    </div>
  );
}

function Sports({ catalog }: { catalog: Catalog }) {
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="Shop by sport" title="Choose your discipline" href="/proathletic/collections/" link="All sports" />
      <div className={s.sports}>
        {catalog.collections.map((c, i) => (
          <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={cx(s.sport, c.slug === "neon-protocol" && s.sportHot)}>
            <Img src={c.image_url} alt={c.name} />
            <span className={s.sportNum}>0{i + 1}</span>
            <div className={s.sportText}>
              <h3>{c.name}</h3>
              <span>{c.subtitle} · {catalog.products.filter((p) => p.collections.includes(c.slug)).length} products</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Rail({ title, label, href, products, catalog }: { title: string; label: string; href: string; products: Product[]; catalog: Catalog }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.75, behavior: "smooth" });
  return (
    <section className={s.section}>
      <div className="pa-container">
        <div className={s.headWrap}>
          <Head label={label} title={title} href={href} />
          <div className={s.arrows}>
            <button type="button" onClick={() => go(-1)} aria-label="Previous">←</button>
            <button type="button" onClick={() => go(1)} aria-label="Next">→</button>
          </div>
        </div>
      </div>
      <div className={s.rail} ref={ref}>
        {products.map((p, k) => <div key={p.id} className={s.railItem}><PaProductCard product={p} categories={catalog.categories} priority={k < 2} /></div>)}
      </div>
    </section>
  );
}

function Limited({ banner: b, catalog }: { banner: Banner; catalog: Catalog }) {
  const slug = b.cta_href?.split("/collections/")[1]?.replace(/\/$/, "");
  const items = catalog.products.filter((p) => (slug ? p.collections.includes(slug) : p.is_limited)).slice(0, 3);
  return (
    <section className={s.limited} aria-label={b.title}>
      <div className={s.limitedMedia}><Img src={b.image_url} alt="" /></div>
      <div className={cx("pa-container", s.limitedInner)}>
        <div className={s.limitedText}>
          <p className={s.limitedTag}>Limited drop · No restocks</p>
          <h2 className={cx("pa-display", s.limitedTitle)}>{b.title}</h2>
          <p>{b.subtitle}</p>
          {b.cta_href && <Link href={b.cta_href} className="pa-btn pa-btn--orange">{b.cta_label ?? "Shop the drop"} →</Link>}
        </div>
        <div className={s.limitedItems}>
          {items.map((p) => <PaProductCard key={p.id} product={p} categories={catalog.categories} />)}
        </div>
      </div>
    </section>
  );
}

function Best({ products, catalog }: { products: Product[]; catalog: Catalog }) {
  const [cat, setCat] = useState("all");
  const cats = catalog.categories.filter((c) => products.some((p) => p.category === c.slug));
  const list = (cat === "all" ? products : products.filter((p) => p.category === cat)).slice(0, 8);
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="Most wanted" title="Best sellers" href="/proathletic/best-sellers/" />
      <div className={s.filters} role="tablist">
        {[{ slug: "all", name: "All" }, ...cats].map((c) => (
          <button key={c.slug} type="button" role="tab" aria-selected={cat === c.slug} className={cx(s.filter, cat === c.slug && s.filterOn)} onClick={() => setCat(c.slug)}>{c.name}</button>
        ))}
      </div>
      <div className={s.grid}>{list.map((p) => <PaProductCard key={p.id} product={p} categories={catalog.categories} />)}</div>
    </section>
  );
}

function CategoryIndex({ catalog }: { catalog: Catalog }) {
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="Index" title="Shop by category" />
      <ul className={s.index}>
        {catalog.categories.map((c, i) => {
          const n = catalog.products.filter((p) => p.category === c.slug).length;
          return (
            <li key={c.id}>
              <Link href={`/proathletic/categories/${c.slug}/`}>
                <span className={s.indexNum}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.indexName}>{c.name}</span>
                <span className={s.indexCount}>{n} items</span>
                <span className={s.indexArrow}>→</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Promo({ banners }: { banners: Banner[] }) {
  return (
    <section className={cx("pa-container", s.section, s.promo)}>
      {banners.map((b) => (
        <Link key={b.id} href={b.cta_href ?? "/proathletic/shop/"} className={s.promoCard}>
          <Img src={b.image_url} alt="" />
          <div className={s.promoText}>
            <p className="pa-label">{b.subtitle}</p>
            <h3 className="pa-display">{b.title}</h3>
            <span className="pa-link">{b.cta_label ?? "Shop now"} →</span>
          </div>
        </Link>
      ))}
    </section>
  );
}

function Tech() {
  const f = [
    ["QD", "Quick-dry", "Moisture moves off the skin and evaporates fast — no heavy, wet layers."],
    ["4W", "4-way stretch", "Full range of motion through squats, sprints and combinations."],
    ["RF", "Reflective", "High-visibility details for early-morning and night sessions."],
    ["FL", "Flatlock seams", "Low-profile seams that reduce chafe on long efforts."],
  ];
  return (
    <section className={s.tech}>
      <div className={cx("pa-container")}>
        <Head label="Engineered" title="Built to perform" />
        <div className={s.techGrid}>
          {f.map(([code, t, d]) => (
            <div key={code} className={s.techItem}>
              <span className={s.techCode}>{code}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Statement() {
  return (
    <section className={cx("pa-container", s.statement)}>
      <p className={cx("pa-display", s.statementText)}>
        Train with <em>intent.</em><br />Recover with <span>purpose.</span>
      </p>
      <Link href="/proathletic/about/" className="pa-link">Our mission →</Link>
    </section>
  );
}
