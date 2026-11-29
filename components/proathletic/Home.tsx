"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BrandVideo, useReveal, useTopPanel } from "@/components/shared/BrandVideo";
import { Img } from "@/components/shared/Img";
import { PartnersStrip } from "@/components/shared/PartnersStrip";
import { cx } from "@/components/shared/types";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Banner, BrandContent, Catalog, Partner, Product } from "@/lib/types";
import { PaProductCard } from "./ProductCard";
import s from "@/styles/proathletic/home.module.css";
import v from "@/styles/proathletic/video.module.css";
import pt from "@/styles/proathletic/partners.module.css";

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
      {sec.new_arrivals && newIn.length > 0 && <Rail title="pa.home.dropped" label="pa.nav.newArrivals" href="/proathletic/new-arrivals/" products={newIn} catalog={catalog} />}
      {sec.video !== false && by("video").length > 0 && <Films banners={by("video")} />}
      {sec.campaign && by("campaign")[0] && <Limited banner={by("campaign")[0]} catalog={catalog} />}
      {sec.bestsellers && best.length > 0 && <Best products={best} catalog={catalog} />}
      {sec.marquee && <CategoryIndex catalog={catalog} />}
      {sec.promo && by("promo").length > 0 && <Promo banners={by("promo").slice(0, 2)} />}
      <Tech />
      {sec.partners !== false && content.partners.length > 0 && <Partners partners={content.partners} background={by("partners")[0]} />}
      {sec.story && <Statement />}
    </>
  );
}

function Hero({ banners }: { banners: Banner[] }) {
  const { t, lang } = useI18n();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (banners.length < 2 || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % banners.length), 6500);
    return () => clearTimeout(t);
  }, [i, banners.length, paused]);
  return (
    <section className={s.hero} aria-roledescription="carousel" aria-label={t("pa.home.campaigns")} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {banners.map((b, k) => (
        <div key={b.id} className={cx(s.slide, k === i && s.slideOn)} aria-hidden={k !== i} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${banners.length}`}>
          {b.video_url ? (
            <BrandVideo src={b.video_url} mobileSrc={b.mobile_video_url} poster={b.image_url} styles={v} className={cx(v.fill, v.heroFill)} priority={k === 0} active={k === i} controls={k === i} />
          ) : (
            <Img src={b.image_url} alt="" className={s.heroImg} priority={k === 0} />
          )}
          <div className={cx("pa-container", s.heroContent)}>
            <p className="pa-label">0{k + 1} / {t("pa.home.campaign")}</p>
            <h1 className={cx("pa-display", s.heroTitle)}>{loc(b, "title", lang)}</h1>
            {b.subtitle && <p className={s.heroSub}>{loc(b, "subtitle", lang)}</p>}
            <div className={s.heroCtas}>
              {b.cta_href && <Link href={b.cta_href} className="pa-btn" tabIndex={k === i ? 0 : -1}>{loc(b, "cta_label", lang) || t("common.shopNow")} →</Link>}
              {b.secondary_href && <Link href={b.secondary_href} className="pa-btn pa-btn--outline" tabIndex={k === i ? 0 : -1}>{loc(b, "secondary_label", lang)}</Link>}
            </div>
          </div>
        </div>
      ))}
      {banners.length > 1 && (
        <div className={cx("pa-container", s.progress)}>
          {banners.map((b, k) => (
            <button key={b.id} type="button" onClick={() => setI(k)} aria-label={`${k + 1}: ${loc(b, "title", lang)}`} aria-current={k === i} className={cx(s.bar, k === i && s.barOn, paused && s.barPaused)}>
              <span />
              <em>{loc(b, "title", lang)}</em>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** Full-bleed training films; sticky panels so each one slides over the last. */
function Films({ banners }: { banners: Banner[] }) {
  const { t } = useI18n();
  const { ref, top } = useTopPanel(banners.length);
  return (
    <section className={v.films} aria-label={t("video.films")} ref={ref}>
      {banners.map((b, i) => <Film key={b.id} banner={b} index={i} total={banners.length} onTop={i === top} />)}
    </section>
  );
}

function Film({ banner: b, index, total, onTop }: { banner: Banner; index: number; total: number; onTop: boolean }) {
  const { t, lang } = useI18n();
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div className={v.panel} ref={ref}>
      {b.video_url ? (
        <BrandVideo src={b.video_url} mobileSrc={b.mobile_video_url} poster={b.image_url} alt={loc(b, "title", lang)} styles={v} className={v.fill} active={onTop} />
      ) : (
        <Img src={b.image_url} alt="" className={v.fillImg} />
      )}
      <div className={cx("pa-container", v.copy, shown && v.copyOn)}>
        <p className="pa-label">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")} — {t("pa.video.eyebrow")}</p>
        <h2 className={cx("pa-display", v.title)}>{loc(b, "title", lang)}</h2>
        {b.subtitle && <p className={v.lead}>{loc(b, "subtitle", lang)}</p>}
        <div className={v.ctas}>
          {b.cta_label && b.cta_href && <Link href={b.cta_href} className="pa-btn">{loc(b, "cta_label", lang)} →</Link>}
          {b.secondary_label && b.secondary_href && <Link href={b.secondary_href} className="pa-btn pa-btn--outline">{loc(b, "secondary_label", lang)}</Link>}
        </div>
      </div>
      <span className={v.stripe} aria-hidden />
    </div>
  );
}

function Partners({ partners, background: bg }: { partners: Partner[]; background?: Banner }) {
  const { t } = useI18n();
  const body = (
    <>
      <Head label="partners.eyebrow" title="partners.title" />
      <PartnersStrip partners={partners} styles={pt} />
    </>
  );
  if (!bg?.video_url) return <section className={cx("pa-container", s.section)} aria-label={t("partners.title")}>{body}</section>;
  return (
    <section className={pt.band} aria-label={t("partners.title")}>
      <BrandVideo src={bg.video_url} mobileSrc={bg.mobile_video_url} poster={bg.image_url} styles={v} className={v.fill} />
      <div className={cx("pa-container", pt.bandInner)}>{body}</div>
    </section>
  );
}

/** label / title / link are i18n keys. */
function Head({ label, title, href, link = "common.viewAll" }: { label: string; title: string; href?: string; link?: string }) {
  const { t } = useI18n();
  return (
    <div className={s.head}>
      <div>
        <p className="pa-label">{t(label)}</p>
        <h2 className={cx("pa-display", s.headTitle)}>{t(title)}</h2>
      </div>
      {href && <Link href={href} className="pa-link">{t(link)} →</Link>}
    </div>
  );
}

function Sports({ catalog }: { catalog: Catalog }) {
  const { t, lang } = useI18n();
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="pa.home.bySport" title="pa.home.discipline" href="/proathletic/collections/" link="pa.home.allSports" />
      <div className={s.sports}>
        {catalog.collections.map((c, i) => (
          <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={cx(s.sport, c.slug === "neon-protocol" && s.sportHot)}>
            <Img src={c.image_url} alt={loc(c, "name", lang)} />
            <span className={s.sportNum}>0{i + 1}</span>
            <div className={s.sportText}>
              <h3>{loc(c, "name", lang)}</h3>
              <span>{loc(c, "subtitle", lang)} · {t("common.products", { n: catalog.products.filter((p) => p.collections.includes(c.slug)).length })}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Rail({ title, label, href, products, catalog }: { title: string; label: string; href: string; products: Product[]; catalog: Catalog }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const go = (d: number) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.75, behavior: "smooth" });
  return (
    <section className={s.section}>
      <div className="pa-container">
        <div className={s.headWrap}>
          <Head label={label} title={title} href={href} />
          <div className={s.arrows}>
            <button type="button" onClick={() => go(-1)} aria-label={t("common.prev")}>←</button>
            <button type="button" onClick={() => go(1)} aria-label={t("common.next")}>→</button>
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
  const { t, lang } = useI18n();
  const slug = b.cta_href?.split("/collections/")[1]?.replace(/\/$/, "");
  const items = catalog.products.filter((p) => (slug ? p.collections.includes(slug) : p.is_limited)).slice(0, 3);
  return (
    <section className={s.limited} aria-label={loc(b, "title", lang)}>
      <div className={s.limitedMedia}><Img src={b.image_url} alt="" /></div>
      <div className={cx("pa-container", s.limitedInner)}>
        <div className={s.limitedText}>
          <p className={s.limitedTag}>{t("pa.home.limitedTag")}</p>
          <h2 className={cx("pa-display", s.limitedTitle)}>{loc(b, "title", lang)}</h2>
          <p>{loc(b, "subtitle", lang)}</p>
          {b.cta_href && <Link href={b.cta_href} className="pa-btn pa-btn--orange">{loc(b, "cta_label", lang) || t("pa.home.shopDrop")} →</Link>}
        </div>
        <div className={s.limitedItems}>
          {items.map((p) => <PaProductCard key={p.id} product={p} categories={catalog.categories} />)}
        </div>
      </div>
    </section>
  );
}

function Best({ products, catalog }: { products: Product[]; catalog: Catalog }) {
  const { t, lang } = useI18n();
  const [cat, setCat] = useState("all");
  const cats = catalog.categories.filter((c) => products.some((p) => p.category === c.slug));
  const list = (cat === "all" ? products : products.filter((p) => p.category === cat)).slice(0, 8);
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="pa.home.mostWanted" title="nav.bestSellers" href="/proathletic/best-sellers/" />
      <div className={s.filters} role="tablist">
        {[{ slug: "all", name: "" }, ...cats].map((c) => (
          <button key={c.slug} type="button" role="tab" aria-selected={cat === c.slug} className={cx(s.filter, cat === c.slug && s.filterOn)} onClick={() => setCat(c.slug)}>{c.slug === "all" ? t("common.all") : loc(c as Catalog["categories"][number], "name", lang)}</button>
        ))}
      </div>
      <div className={s.grid}>{list.map((p) => <PaProductCard key={p.id} product={p} categories={catalog.categories} />)}</div>
    </section>
  );
}

function CategoryIndex({ catalog }: { catalog: Catalog }) {
  const { t, lang } = useI18n();
  return (
    <section className={cx("pa-container", s.section)}>
      <Head label="pa.home.index" title="pa.home.byCategory" />
      <ul className={s.index}>
        {catalog.categories.map((c, i) => {
          const n = catalog.products.filter((p) => p.category === c.slug).length;
          return (
            <li key={c.id}>
              <Link href={`/proathletic/categories/${c.slug}/`}>
                <span className={s.indexNum}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.indexName}>{loc(c, "name", lang)}</span>
                <span className={s.indexCount}>{t("common.items", { n })}</span>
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
  const { t, lang } = useI18n();
  return (
    <section className={cx("pa-container", s.section, s.promo)}>
      {banners.map((b) => (
        <Link key={b.id} href={b.cta_href ?? "/proathletic/shop/"} className={s.promoCard}>
          <Img src={b.image_url} alt="" />
          <div className={s.promoText}>
            <p className="pa-label">{loc(b, "subtitle", lang)}</p>
            <h3 className="pa-display">{loc(b, "title", lang)}</h3>
            <span className="pa-link">{loc(b, "cta_label", lang) || t("common.shopNow")} →</span>
          </div>
        </Link>
      ))}
    </section>
  );
}

function Tech() {
  const { t } = useI18n();
  const f = [
    ["QD", t("pa.tech.qd"), t("pa.tech.qdText")],
    ["4W", t("pa.tech.4w"), t("pa.tech.4wText")],
    ["RF", t("pa.tech.rf"), t("pa.tech.rfText")],
    ["FL", t("pa.tech.fl"), t("pa.tech.flText")],
  ];
  return (
    <section className={s.tech}>
      <div className={cx("pa-container")}>
        <Head label="pa.tech.label" title="pa.tech.title" />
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
  const { t } = useI18n();
  return (
    <section className={cx("pa-container", s.statement)}>
      <p className={cx("pa-display", s.statementText)}>
        {t("pa.stmt.a")} <em>{t("pa.stmt.b")}</em><br />{t("pa.stmt.c")} <span>{t("pa.stmt.d")}</span>
      </p>
      <Link href="/proathletic/about/" className="pa-link">{t("pa.stmt.mission")} →</Link>
    </section>
  );
}
