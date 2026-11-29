"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { BrandVideo, useReveal, useTopPanel } from "@/components/shared/BrandVideo";
import { Img } from "@/components/shared/Img";
import { PartnersStrip } from "@/components/shared/PartnersStrip";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import type { Banner, BrandContent, Catalog, Partner, Product } from "@/lib/types";
import { CornerHorn, Juldyz, OrnamentBand, OrnamentDivider, QoshqarMuiz, Shanyraq, TumarBorder } from "./Ornaments";
import { TynProductCard } from "./ProductCard";
import s from "@/styles/tyn/home.module.css";
import v from "@/styles/tyn/video.module.css";
import pt from "@/styles/tyn/partners.module.css";

/** Kazakh word → i18n key of its meaning. */
const WORDS: [string, string][] = [
  ["TYNYSHTYQ", "tyn.word.tynyshtyq"],
  ["TEPE-TEŇDIK", "tyn.word.tepe"],
  ["TEREŇ", "tyn.word.teren"],
  ["ERKIN", "tyn.word.erkin"],
  ["ASYQPA", "tyn.word.asyqpa"],
  ["QOZĞAL", "tyn.word.qozgal"],
  ["ÖZ JOLYM", "tyn.word.ozjolym"],
];

const MEANINGS: Record<string, string> = { belgi: "tyn.mean.belgi", kundelikti: "tyn.mean.kundelikti", qurylym: "tyn.mean.qurylym", asyqpa: "tyn.mean.asyqpa", dala: "tyn.mean.dala" };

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
      {sec.new_arrivals && newIn.length > 0 && <Rail title="tyn.home.newTitle" kazakh="Жаңа түсімдер" href="/tyn/new-arrivals/" products={newIn} />}
      {sec.video !== false && by("video").length > 0 && <Films banners={by("video")} />}
      {sec.campaign && by("campaign")[0] && <Campaign banner={by("campaign")[0]} />}
      {sec.bestsellers && best.length > 0 && <Bestsellers products={best} catalog={catalog} />}
      {sec.story && by("story")[0] && <Story banner={by("story")[0]} />}
      {sec.promo && by("promo").length > 0 && <PromoDuo banners={by("promo").slice(0, 2)} />}
      {featured.length > 0 && <Rail title="tyn.home.editors" kazakh="Таңдаулы" href="/tyn/shop/" products={featured} tone="paper" />}
      <Values settings={content.settings.free_shipping_threshold} />
      {sec.partners !== false && content.partners.length > 0 && <Partners partners={content.partners} background={by("partners")[0]} />}
      <Instagram />
    </>
  );
}

/** BOXRAW-style first screen: full-bleed film, copy over it, ornament band at the foot. */
function CinematicHero({ banner: b }: { banner: Banner }) {
  const { t, lang } = useI18n();
  return (
    <section className={v.cine} aria-label="Campaign">
      <BrandVideo src={b.video_url} mobileSrc={b.mobile_video_url} poster={b.image_url} alt={loc(b, "title", lang)} styles={v} className={v.fill} priority />
      <div className={cx("tyn-container", v.cineCopy)}>
        <p className={v.eyebrow}><QoshqarMuiz className={v.horn} /> {t("tyn.hero.eyebrow")}</p>
        <h1 className={cx("tyn-display", v.cineTitle)}>{loc(b, "title", lang)}</h1>
        {b.subtitle && <p className={v.lead}>{loc(b, "subtitle", lang)}</p>}
        <div className={v.ctas}>
          {b.cta_label && b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--light">{loc(b, "cta_label", lang)}</Link>}
          {b.secondary_label && b.secondary_href && <Link href={b.secondary_href} className={v.ghost}>{loc(b, "secondary_label", lang)}</Link>}
        </div>
      </div>
      <OrnamentBand className={v.cineBand} height={20} />
    </section>
  );
}

function Hero({ banner: b }: { banner: Banner }) {
  const { t, lang } = useI18n();
  if (b.video_url) return <CinematicHero banner={b} />;
  return (
    <section className={s.hero} aria-label="Campaign">
      <div className="tyn-container">
        <div className={s.heroMeta}>
          <p className="tyn-eyebrow">{t("tyn.hero.eyebrow")}</p>
          <p className="tyn-eyebrow">{t("tyn.tagline")}</p>
        </div>
        <h1 className={cx("tyn-display", s.heroTitle)}>{loc(b, "title", lang)}</h1>
        <div className={s.heroSide}>
          <Shanyraq className={s.heroSeal} />
          <p className={s.heroLead}>{loc(b, "subtitle", lang)}</p>
          <div className={s.heroCtas}>
            {b.cta_label && b.cta_href && <Link href={b.cta_href} className="tyn-btn">{loc(b, "cta_label", lang)}</Link>}
            {b.secondary_label && b.secondary_href && <Link href={b.secondary_href} className="tyn-btn tyn-btn--ghost">{loc(b, "secondary_label", lang)}</Link>}
          </div>
        </div>
      </div>
      <figure className={s.heroMedia}>
        {b.video_url ? (
          <BrandVideo src={b.video_url} mobileSrc={b.mobile_video_url} poster={b.image_url} alt={loc(b, "title", lang)} styles={v} className={v.hero} priority />
        ) : (
          <Img src={b.image_url} alt={b.title} priority className={s.heroImg} />
        )}
        <figcaption className={s.heroCaption}>
          <span>{t("tyn.hero.lookbook")}</span>
          <span>{t("tyn.hero.shot")}</span>
        </figcaption>
      </figure>
      <OrnamentBand className={s.heroBand} height={22} />
    </section>
  );
}

/**
 * Full-bleed brand films. Panels are sticky, so each film slides over the
 * previous one as you scroll; the copy rises in when its panel arrives.
 */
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
        <Img src={b.image_url} alt={loc(b, "title", lang)} className={v.fillImg} />
      )}
      {index === 0 && <OrnamentBand className={v.band} height={18} />}
      <div className={cx("tyn-container", v.copy, shown && v.copyOn)}>
        <p className={v.eyebrow}>
          <QoshqarMuiz className={v.horn} /> {t("tyn.video.eyebrow")} · {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </p>
        <h2 className={cx("tyn-display", v.title)}>{loc(b, "title", lang)}</h2>
        {b.subtitle && <p className={v.lead}>{loc(b, "subtitle", lang)}</p>}
        <div className={v.ctas}>
          {b.cta_label && b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--light">{loc(b, "cta_label", lang)}</Link>}
          {b.secondary_label && b.secondary_href && <Link href={b.secondary_href} className={v.ghost}>{loc(b, "secondary_label", lang)}</Link>}
        </div>
      </div>
    </div>
  );
}

function Partners({ partners, background: bg }: { partners: Partner[]; background?: Banner }) {
  const { t } = useI18n();
  const body = (
    <>
      <SectionHead kazakh="Серіктестер" title="partners.title" />
      <PartnersStrip partners={partners} styles={pt} />
    </>
  );
  if (!bg?.video_url) return <section className={cx(s.section, "tyn-container")} aria-label={t("partners.title")}>{body}</section>;
  // full-bleed band with a quiet looping film behind the logos
  return (
    <section className={pt.band} aria-label={t("partners.title")}>
      <BrandVideo src={bg.video_url} mobileSrc={bg.mobile_video_url} poster={bg.image_url} styles={v} className={v.fill} />
      <div className={cx("tyn-container", pt.bandInner)}>{body}</div>
    </section>
  );
}

function Marquee() {
  const { t } = useI18n();
  const row = (
    <div className={s.marqueeRow} aria-hidden>
      {WORDS.map(([w, m]) => (
        <span key={w} className={s.marqueeItem}>
          <b>{w}</b>
          <i>{t(m)}</i>
          <QoshqarMuiz className={s.marqueeIcon} />
        </span>
      ))}
    </div>
  );
  return (
    <section className={s.marquee} aria-label={t("tyn.words")}>
      <div className={s.marqueeTrack}>
        {row}
        {row}
      </div>
      <p className="sr-only">{WORDS.map(([w, m]) => `${w}: ${t(m)}`).join(". ")}</p>
    </section>
  );
}

/** title / link are i18n keys (unknown keys render as-is). */
function SectionHead({ kazakh, title, href, link = "common.viewAll", children }: { kazakh: string; title: string; href?: string; link?: string; children?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className={s.head}>
      <div>
        <p className={s.headKz}>{kazakh}</p>
        <h2 className={cx("tyn-display", s.headTitle)}>{t(title)}</h2>
      </div>
      <div className={s.headRight}>
        {children}
        {href && <Link href={href} className="tyn-link">{t(link)}</Link>}
      </div>
    </div>
  );
}

function Collections({ catalog }: { catalog: Catalog }) {
  const { t, lang } = useI18n();
  const list = catalog.collections.slice(0, 5);
  return (
    <section className={cx(s.section, "tyn-container")} aria-labelledby="tyn-cols">
      <SectionHead kazakh="Коллекциялар" title="nav.collections" href="/tyn/collections/" />
      <div className={s.colGrid} id="tyn-cols">
        {list.map((c, i) => {
          const count = catalog.products.filter((p) => p.collections.includes(c.slug)).length;
          return (
            <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={cx(s.colTile, i === 0 && s.colTileLarge)}>
              <Img src={c.image_url} alt={loc(c, "name", lang)} className={s.colImg} />
              <span className={s.colIndex}>0{i + 1}</span>
              <div className={s.colText}>
                <span className={s.colMeaning}>{MEANINGS[c.slug] ? t(MEANINGS[c.slug]) : loc(c, "subtitle", lang)}</span>
                <h3 className={s.colName}>{loc(c, "name", lang)}</h3>
                <span className={s.colSub}>{loc(c, "subtitle", lang)} · {t("common.pieces", { n: count })}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Rail({ title, kazakh, href, products, tone }: { title: string; kazakh: string; href: string; products: Product[]; tone?: "paper" }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className={cx(s.railSection, tone === "paper" && s.paper)}>
      <div className="tyn-container">
        <SectionHead kazakh={kazakh} title={title} href={href}>
          <div className={s.arrows}>
            <button type="button" onClick={() => scroll(-1)} aria-label={t("common.prev")}>←</button>
            <button type="button" onClick={() => scroll(1)} aria-label={t("common.next")}>→</button>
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
  const { t, lang } = useI18n();
  return (
    <section className={s.campaign} aria-label={b.title}>
      <div className={cx(s.campaignInner, "tyn-container")}>
        <div className={s.campaignText}>
          <p className="tyn-eyebrow" style={{ color: "var(--tyn-gold-soft)" }}>{t("tyn.campaign.eyebrow")}</p>
          <h2 className={cx("tyn-display", s.campaignTitle)}>{loc(b, "title", lang)}</h2>
          <p className={s.campaignLead}>{loc(b, "subtitle", lang)}</p>
          {b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--light">{loc(b, "cta_label", lang) || t("common.shopNow")}</Link>}
          <ul className={s.campaignWords}>
            {WORDS.slice(3).map(([w, m]) => (
              <li key={w}><Juldyz className={s.star} /> <b>{w}</b> <i>{t(m)}</i></li>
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
  const { t, lang } = useI18n();
  const tabs = useMemo(() => {
    const cats = catalog.categories.filter((c) => products.some((p) => p.category === c.slug));
    return [{ slug: "all", name: "" }, ...cats];
  }, [catalog.categories, products]);
  const [tab, setTab] = useState("all");
  const list = (tab === "all" ? products : products.filter((p) => p.category === tab)).slice(0, 8);
  return (
    <section className={cx(s.section, "tyn-container")} aria-labelledby="tyn-best">
      <SectionHead kazakh="Ең көп сатылатын" title="nav.bestSellers" href="/tyn/best-sellers/" />
      <div className={s.tabs} role="tablist" id="tyn-best">
        {tabs.map((tb) => (
          <button key={tb.slug} type="button" role="tab" aria-selected={tab === tb.slug} className={cx(s.tab, tab === tb.slug && s.tabOn)} onClick={() => setTab(tb.slug)}>
            {tb.slug === "all" ? t("common.all") : loc(tb as Catalog["categories"][number], "name", lang)}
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
  const { t, lang } = useI18n();
  return (
    <section className={cx(s.story, "tyn-pattern")} aria-label={b.title}>
      <div className={cx(s.storyInner, "tyn-container")}>
        <figure className={s.storyMedia}>
          <Img src={b.image_url} alt={loc(b, "title", lang)} />
          <figcaption>{t("tyn.story.caption")}</figcaption>
        </figure>
        <div className={s.storyText}>
          <OrnamentDivider className={s.divider} />
          <p className="tyn-eyebrow">{t("tyn.story.eyebrow")}</p>
          <h2 className={cx("tyn-display", s.storyTitle)}>{loc(b, "title", lang)}</h2>
          <p className={s.storyQuote}>{loc(b, "subtitle", lang)}</p>
          <dl className={s.gloss}>
            <div><dt>TYN · тың</dt><dd>{t("tyn.gloss.tyn")}</dd></div>
            <div><dt>Ою-өрнек</dt><dd>{t("tyn.gloss.oyu")}</dd></div>
            <div><dt>Қошқар мүйіз</dt><dd>{t("tyn.gloss.horn")}</dd></div>
          </dl>
          {b.cta_href && <Link href={b.cta_href} className="tyn-btn tyn-btn--ghost">{loc(b, "cta_label", lang) || t("common.readMore")}</Link>}
        </div>
      </div>
    </section>
  );
}

function PromoDuo({ banners }: { banners: Banner[] }) {
  const { t, lang } = useI18n();
  return (
    <section className={cx(s.section, "tyn-container")} aria-label={t("tyn.featuredLines")}>
      <div className={s.duo}>
        {banners.map((b) => (
          <Link key={b.id} href={b.cta_href ?? "/tyn/shop/"} className={s.duoCard}>
            <div className={s.duoMedia}><Img src={b.image_url} alt={loc(b, "title", lang)} /></div>
            <div className={s.duoText}>
              <h3>{loc(b, "title", lang)}</h3>
              <p>{loc(b, "subtitle", lang)}</p>
              <span className="tyn-link">{loc(b, "cta_label", lang) || t("common.shopNow")}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Values({ settings: threshold }: { settings: number }) {
  const { t } = useI18n();
  const items = [
    [t("tyn.val1.t"), t("tyn.val1.d")],
    [t("tyn.val2.t"), t("tyn.val2.d")],
    [t("tyn.val3.t", { amount: `${new Intl.NumberFormat("ru-RU").format(threshold).replace(/\u00a0/g, " ")} ₸` }), t("tyn.val3.d")],
    [t("tyn.val4.t"), t("tyn.val4.d")],
  ];
  return (
    <section className={s.values} aria-label={t("tyn.why")}>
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
  const { t } = useI18n();
  const tiles = ["/media/tyn/mascot-1.png", "/media/tyn/graphic-own-pace-detail.jpg", "/media/tyn/mascot-2.png", "/media/tyn/graphic-quiet-energy-model.jpg", "/media/tyn/mascot-3.png", "/media/tyn/basic-detail-1.jpg"];
  return (
    <section className={cx(s.section, "tyn-container")} aria-label="Instagram">
      <SectionHead kazakh="Бізбен бірге" title={INSTAGRAM_HANDLE} href={INSTAGRAM_URL} link="common.followIg" />
      <div className={s.insta}>
        {tiles.map((tile, i) => (
          <a key={tile} href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={cx(s.instaTile, tile.endsWith(".png") && s.instaArt)} aria-label={`${t("common.instagram")} ${i + 1}`}>
            <Img src={tile} alt="" />
          </a>
        ))}
      </div>
    </section>
  );
}
