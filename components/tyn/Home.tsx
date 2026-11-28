"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import type { Banner, BrandContent, Catalog, Product } from "@/lib/types";
import { CornerHorn, Juldyz, OrnamentBand, OrnamentDivider, QoshqarMuiz, Shanyraq, TumarBorder } from "./Ornaments";
import { TynProductCard } from "./ProductCard";
import s from "@/styles/tyn/home.module.css";

const WORDS: [string, string][] = [
  ["TYNYSHTYQ", "тыныштық — silence"],
  ["TEPE-TEŇDIK", "теңдік — balance"],
  ["TEREŇ", "терең — deep"],
  ["ERKIN", "еркін — free"],
  ["ASYQPA", "асықпа — don't rush"],
  ["QOZĞAL", "қозғал — keep moving"],
  ["ÖZ JOLYM", "өз жолым — my own road"],
];

const MEANINGS: Record<string, string> = {
  belgi: "белгі — sign",
  kundelikti: "күнделікті — everyday",
  qurylym: "құрылым — structure",
  asyqpa: "асықпа — don't rush",
  dala: "дала — steppe",
};

export function TynHome({ catalog: c0, content: k0 }: { catalog: Catalog; content: BrandContent }) {
  const { data: catalog } = useLive(c0, () => getCatalog("tyn"));
  const { data: content } = useLive(k0, () => getBrandContent("tyn"));
  const sec = content.settings.sections;
  const by = (p: Banner["placement"]) => content.banners.filter((b) => b.placement === p);
  const newIn = catalog.products.filter((p) => p.is_new).slice(0, 10);
  const best = catalog.products.filter((p) => p.is_bestseller);
  const featured = catalog.products.filter((p) => p.is_featured);

  return (
    <>
      {sec.hero && by("hero")[0] && <Hero banner={by("hero")[0]} />}
      {sec.marquee && <Marquee />}
      {sec.collections && catalog.collections.length > 0 && <Collections catalog={catalog} />}
      {sec.new_arrivals && newIn.length > 0 && <Rail title="New arrivals" kazakh="Жаңа түсімдер" href="/tyn/new-arrivals/" products={newIn} />}
      {sec.campaign && by("campaign")[0] && <Campaign banner={by("campaign")[0]} />}
      {sec.bestsellers && best.length > 0 && <Bestsellers products={best} catalog={catalog} />}
      {sec.story && by("story")[0] && <Story banner={by("story")[0]} />}
      {sec.promo && by("promo").length > 0 && <PromoDuo banners={by("promo").slice(0, 2)} />}
      {featured.length > 0 && <Rail title="Editor's selection" kazakh="Таңдаулы" href="/tyn/shop/" products={featured} tone="paper" />}
      <Values settings={content.settings.free_shipping_threshold} />
      <Instagram />
    </>
  );
}

function Hero({ banner: b }: { banner: Banner }) {
  return (
    <section className={s.hero} aria-label="Campaign">
      <div className="tyn-container">
        <div className={s.heroMeta}>
          <p className="tyn-eyebrow">AW26 · Almaty · Жаңа коллекция</p>
          <p className="tyn-eyebrow">Kazakh heritage × modern streetwear</p>
        </div>
        <h1 className={cx("tyn-display", s.heroTitle)}>{b.title}</h1>
        <div className={s.heroSide}>
          <Shanyraq className={s.heroSeal} />
          <p className={s.heroLead}>{b.subtitle}</p>
          <div className={s.heroCtas}>
            {b.cta_label && b.cta_href && <Link href={b.cta_href} className="tyn-btn">{b.cta_label}</Link>}
            {b.secondary_label && b.secondary_href && <Link href={b.secondary_href} className="tyn-btn tyn-btn--ghost">{b.secondary_label}</Link>}
          </div>
        </div>
      </div>
      <figure className={s.heroMedia}>
        <Img src={b.image_url} alt={b.title} priority className={s.heroImg} />
        <figcaption className={s.heroCaption}>
          <span>TYN — AW26 lookbook</span>
          <span>Shot in Almaty</span>
        </figcaption>
      </figure>
      <OrnamentBand className={s.heroBand} height={22} />
    </section>
  );
}

function Marquee() {
  const row = (
    <div className={s.marqueeRow} aria-hidden>
      {WORDS.map(([w, m]) => (
        <span key={w} className={s.marqueeItem}>
          <b>{w}</b>
          <i>{m}</i>
          <QoshqarMuiz className={s.marqueeIcon} />
        </span>
      ))}
    </div>
  );
  return (
    <section className={s.marquee} aria-label="Kazakh words we live by">
      <div className={s.marqueeTrack}>
        {row}
        {row}
      </div>
      <p className="sr-only">{WORDS.map(([w, m]) => `${w}: ${m}`).join(". ")}</p>
    </section>
  );
}

function SectionHead({ kazakh, title, href, link = "View all", children }: { kazakh: string; title: string; href?: string; link?: string; children?: React.ReactNode }) {
  return (
    <div className={s.head}>
      <div>
        <p className={s.headKz}>{kazakh}</p>
        <h2 className={cx("tyn-display", s.headTitle)}>{title}</h2>
      </div>
      <div className={s.headRight}>
        {children}
        {href && <Link href={href} className="tyn-link">{link}</Link>}
      </div>
    </div>
  );
}

function Collections({ catalog }: { catalog: Catalog }) {
  const list = catalog.collections.slice(0, 5);
  return (
    <section className={cx(s.section, "tyn-container")} aria-labelledby="tyn-cols">
      <SectionHead kazakh="Коллекциялар" title="Collections" href="/tyn/collections/" />
      <div className={s.colGrid} id="tyn-cols">
        {list.map((c, i) => {
          const count = catalog.products.filter((p) => p.collections.includes(c.slug)).length;
          return (
            <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={cx(s.colTile, i === 0 && s.colTileLarge)}>
              <Img src={c.image_url} alt={c.name} className={s.colImg} />
              <span className={s.colIndex}>0{i + 1}</span>
              <div className={s.colText}>
                <span className={s.colMeaning}>{MEANINGS[c.slug] ?? c.subtitle}</span>
                <h3 className={s.colName}>{c.name}</h3>
                <span className={s.colSub}>{c.subtitle} · {count} pieces</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Rail({ title, kazakh, href, products, tone }: { title: string; kazakh: string; href: string; products: Product[]; tone?: "paper" }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className={cx(s.railSection, tone === "paper" && s.paper)}>
      <div className="tyn-container">
        <SectionHead kazakh={kazakh} title={title} href={href}>
          <div className={s.arrows}>
            <button type="button" onClick={() => scroll(-1)} aria-label="Scroll left">←</button>
            <button type="button" onClick={() => scroll(1)} aria-label="Scroll right">→</button>
          </div>
        </SectionHead>
      </div>
      <div className={s.rail} ref={ref}>
        {products.map((p, i) => (
          <div key={p.id} className={s.railItem}>
            <TynProductCard product={p} priority={i < 2} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Campaign({ banner: b }: { banner: Banner }) {
  return (
    <section className={s.campaign} aria-label={b.title}>
      <div className={cx(s.campaignInner, "tyn-container")}>
        <div className={s.campaignText}>
          <p className="tyn-eyebrow" style={{ color: "var(--tyn-gold-soft)" }}>Belgi · Graphic language</p>
          <h2 className={cx("tyn-display", s.campaignTitle)}>{b.title}</h2>
          <p className={s.campaignLead}>{b.subtitle}</p>
          {b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--light">{b.cta_label ?? "Shop now"}</Link>}
          <ul className={s.campaignWords}>
            {WORDS.slice(3).map(([w, m]) => (
              <li key={w}><Juldyz className={s.star} /> <b>{w}</b> <i>{m}</i></li>
            ))}
          </ul>
        </div>
        <figure className={s.framed}>
          <CornerHorn className={cx(s.corner, s.c1)} />
          <CornerHorn className={cx(s.corner, s.c2)} />
          <CornerHorn className={cx(s.corner, s.c3)} />
          <CornerHorn className={cx(s.corner, s.c4)} />
          <Img src={b.image_url} alt={b.title} />
        </figure>
      </div>
    </section>
  );
}

function Bestsellers({ products, catalog }: { products: Product[]; catalog: Catalog }) {
  const tabs = useMemo(() => {
    const cats = catalog.categories.filter((c) => products.some((p) => p.category === c.slug));
    return [{ slug: "all", name: "All" }, ...cats];
  }, [catalog.categories, products]);
  const [tab, setTab] = useState("all");
  const list = (tab === "all" ? products : products.filter((p) => p.category === tab)).slice(0, 8);
  return (
    <section className={cx(s.section, "tyn-container")} aria-labelledby="tyn-best">
      <SectionHead kazakh="Ең көп сатылатын" title="Best sellers" href="/tyn/best-sellers/" />
      <div className={s.tabs} role="tablist" id="tyn-best">
        {tabs.map((t) => (
          <button key={t.slug} type="button" role="tab" aria-selected={tab === t.slug} className={cx(s.tab, tab === t.slug && s.tabOn)} onClick={() => setTab(t.slug)}>
            {t.name}
          </button>
        ))}
      </div>
      <div className={s.grid}>
        {list.map((p) => <TynProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}

function Story({ banner: b }: { banner: Banner }) {
  return (
    <section className={cx(s.story, "tyn-pattern")} aria-label={b.title}>
      <div className={cx(s.storyInner, "tyn-container")}>
        <figure className={s.storyMedia}>
          <Img src={b.image_url} alt="TYN collection sheet" />
          <figcaption>Belgi — graphic tees, AW26 line sheet</figcaption>
        </figure>
        <div className={s.storyText}>
          <OrnamentDivider className={s.divider} />
          <p className="tyn-eyebrow">Біздің тарих · Our story</p>
          <h2 className={cx("tyn-display", s.storyTitle)}>{b.title}</h2>
          <p className={s.storyQuote}>{b.subtitle}</p>
          <dl className={s.gloss}>
            <div><dt>TYN · тың</dt><dd>untouched, fresh — like virgin steppe land</dd></div>
            <div><dt>Ою-өрнек</dt><dd>Kazakh ornament; each motif carries a meaning</dd></div>
            <div><dt>Қошқар мүйіз</dt><dd>the ram&apos;s horn — strength and abundance, our signature mark</dd></div>
          </dl>
          {b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--ghost">{b.cta_label ?? "Read more"}</Link>}
        </div>
      </div>
    </section>
  );
}

function PromoDuo({ banners }: { banners: Banner[] }) {
  return (
    <section className={cx(s.section, "tyn-container")} aria-label="Featured lines">
      <div className={s.duo}>
        {banners.map((b) => (
          <Link key={b.id} href={b.cta_href ?? "/tyn/shop/"} className={s.duoCard}>
            <div className={s.duoMedia}><Img src={b.image_url} alt={b.title} /></div>
            <div className={s.duoText}>
              <h3>{b.title}</h3>
              <p>{b.subtitle}</p>
              <span className="tyn-link">{b.cta_label ?? "Shop now"}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Values({ settings: threshold }: { settings: number }) {
  const items = [
    ["Designed in Almaty", "Every piece is drawn and developed in our Almaty studio."],
    ["Heavyweight cotton", "240 gsm jersey and 420 gsm fleece that keep their shape."],
    [`Free delivery from ${new Intl.NumberFormat("ru-RU").format(threshold).replace(/ /g, " ")} ₸`, "Across Kazakhstan, 2–5 working days."],
    ["14-day returns", "Unworn items with tags — easy and free."],
  ];
  return (
    <section className={s.values} aria-label="Why TYN">
      <TumarBorder className={s.tumar} />
      <div className={cx(s.valuesGrid, "tyn-container")}>
        {items.map(([t, d]) => (
          <div key={t} className={s.value}>
            <QoshqarMuiz className={s.valueIcon} />
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
      <TumarBorder className={s.tumar} />
    </section>
  );
}

function Instagram() {
  const tiles = ["/media/tyn/mascot-1.png", "/media/tyn/graphic-own-pace-detail.jpg", "/media/tyn/mascot-2.png", "/media/tyn/graphic-quiet-energy-model.jpg", "/media/tyn/mascot-3.png", "/media/tyn/basic-detail-1.jpg"];
  return (
    <section className={cx(s.section, "tyn-container")} aria-label="Instagram">
      <SectionHead kazakh="Бізбен бірге" title={INSTAGRAM_HANDLE} href={INSTAGRAM_URL} link="Follow on Instagram" />
      <div className={s.insta}>
        {tiles.map((t, i) => (
          <a key={t} href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={cx(s.instaTile, t.endsWith(".png") && s.instaArt)} aria-label={`TYN on Instagram, post ${i + 1}`}>
            <Img src={t} alt="" />
          </a>
        ))}
      </div>
    </section>
  );
}
