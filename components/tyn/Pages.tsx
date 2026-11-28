"use client";

import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import { loc, useI18n } from "@/lib/i18n";
import type { Catalog, StoreSettings } from "@/lib/types";
import { TynLogo } from "./Logo";
import { CornerHorn, OrnamentBand, OrnamentDivider, QoshqarMuiz, Shanyraq, TumarBorder } from "./Ornaments";
import s from "@/styles/tyn/pages.module.css";

const MEANINGS: Record<string, string> = { belgi: "tyn.mean.belgi", kundelikti: "tyn.mean.kundelikti", qurylym: "tyn.mean.qurylym", asyqpa: "tyn.mean.asyqpa", dala: "tyn.mean.dala" };

function PageHead({ kz, title, intro }: { kz: string; title: string; intro?: string }) {
  return (
    <header className={s.head}>
      <div className="tyn-container">
        <p className={s.kz}>{kz}</p>
        <h1 className={cx("tyn-display", s.title)}>{title}</h1>
        {intro && <p className={s.intro}>{intro}</p>}
      </div>
      <OrnamentBand className={s.band} height={16} />
    </header>
  );
}

export function TynCollectionsIndex({ catalog }: { catalog: Catalog }) {
  const { t, lang } = useI18n();
  return (
    <div className={s.page}>
      <PageHead kz="Коллекциялар" title={t("nav.collections")} intro={t("tyn.cols.intro")} />
      <div className={cx("tyn-container", s.collections)}>
        {catalog.collections.length === 0 && <p className={s.emptyText}>{t("tyn.cols.empty")}</p>}
        {catalog.collections.map((c, i) => {
          const count = catalog.products.filter((p) => p.collections.includes(c.slug)).length;
          const name = loc(c, "name", lang);
          return (
            <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={cx(s.colRow, i % 2 === 1 && s.colRowAlt)}>
              <div className={s.colMedia}><Img src={c.image_url} alt={name} /></div>
              <div className={s.colBody}>
                <span className={s.colNum}>0{i + 1} / 0{catalog.collections.length}</span>
                <p className={s.kz}>{MEANINGS[c.slug] ? t(MEANINGS[c.slug]) : loc(c, "subtitle", lang)}</p>
                <h2 className="tyn-display">{name}</h2>
                <p className={s.colSub}>{loc(c, "subtitle", lang)} · {t("common.pieces", { n: count })}</p>
                <p className={s.colDesc}>{loc(c, "description", lang)}</p>
                <span className="tyn-link">{t("tyn.cols.explore", { name })}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function TynAbout() {
  const { t } = useI18n();
  const motifs = [
    { icon: <QoshqarMuiz className={s.motifIcon} />, name: "Қошқар мүйіз", latin: "Qoshqar müiz", meaning: t("tyn.about.horn") },
    { icon: <Shanyraq className={s.motifIcon} />, name: "Шаңырақ", latin: "Shaňyraq", meaning: t("tyn.about.shanyraq") },
    { icon: <TumarBorder className={s.motifStrip} />, name: "Тұмарша", latin: "Tumarsha", meaning: t("tyn.about.tumar") },
  ];
  return (
    <div className={s.page}>
      <PageHead kz={t("tyn.about.kz")} title={t("tyn.tagline")} />
      <section className={cx("tyn-container", s.split)}>
        <div className={s.lead}>
          <TynLogo className={s.aboutLogo} />
          <p className="tyn-serif">{t("tyn.about.lead")}</p>
        </div>
        <div className={s.prose}>
          <p>{t("tyn.about.p1")}</p>
          <p>{t("tyn.about.p2")}</p>
          <p>{t("tyn.about.p3")}</p>
          <p>{t("tyn.about.p4")}</p>
        </div>
      </section>

      <section className={s.motifs}>
        <div className="tyn-container">
          <OrnamentDivider className={s.divider} label={t("tyn.about.ornaments")} />
          <div className={s.motifGrid}>
            {motifs.map((m) => (
              <article key={m.latin} className={s.motif}>
                <div className={s.motifArt}>{m.icon}</div>
                <h2>{m.name}</h2>
                <p className={s.motifLatin}>{m.latin}</p>
                <p>{m.meaning}</p>
              </article>
            ))}
          </div>
          <p className={s.note}>{t("tyn.about.note")}</p>
        </div>
      </section>

      <section className={cx("tyn-container", s.figureRow)}>
        <figure className={s.framed}>
          <CornerHorn className={cx(s.corner, s.c1)} />
          <CornerHorn className={cx(s.corner, s.c4)} />
          <Img src="/media/tyn/sheet-graphic.jpg" alt={t("tyn.story.caption")} />
          <figcaption>{t("tyn.story.caption")}</figcaption>
        </figure>
        <div className={s.numbers}>
          <div><b>240</b><span>{t("tyn.about.n1")}</span></div>
          <div><b>05</b><span>{t("tyn.about.n2")}</span></div>
          <div><b>2024</b><span>{t("tyn.about.n3")}</span></div>
          <Link href="/tyn/concept/" className="tyn-btn tyn-btn--ghost">{t("tyn.about.openConcept")}</Link>
        </div>
      </section>
    </div>
  );
}

export function TynContact({ settings }: { settings: StoreSettings }) {
  const { t } = useI18n();
  return (
    <div className={s.page}>
      <PageHead kz="Байланыс" title={t("nav.contact")} intro={t("contact.intro")} />
      <section className={cx("tyn-container", s.contact)}>
        <div className={s.contactInfo}>
          <Shanyraq className={s.contactSeal} />
          <dl>
            <div><dt>{t("form.email")}</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>
            <div><dt>{t("form.phone")}</dt><dd><a href={`tel:${(settings.phone ?? "").replace(/\s/g, "")}`}>{settings.phone}</a></dd></div>
            <div><dt>{t("contact.studio")}</dt><dd>{settings.address}</dd></div>
            <div><dt>Instagram</dt><dd><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">{INSTAGRAM_HANDLE}</a></dd></div>
            <div><dt>{t("contact.hours")}</dt><dd>{t("contact.hoursValue")}</dd></div>
          </dl>
          <p className={s.contactLinks}><Link href="/shipping/">{t("nav.shipping")}</Link> · <Link href="/returns/">{t("nav.returns")}</Link> · <Link href="/faq/">{t("nav.faq")}</Link></p>
        </div>
        <ContactForm brand="tyn" styles={s} />
      </section>
    </div>
  );
}

export function TynConcept() {
  const { t } = useI18n();
  const sheets = [
    { src: "/media/tyn/sheet-graphic.jpg", title: t("tyn.concept.s1t"), text: t("tyn.concept.s1d"), href: "/tyn/collections/belgi/" },
    { src: "/media/tyn/sheet-basic.jpg", title: t("tyn.concept.s2t"), text: t("tyn.concept.s2d"), href: "/tyn/collections/kundelikti/" },
    { src: "/media/tyn/sheet-construction.jpg", title: t("tyn.concept.s3t"), text: t("tyn.concept.s3d"), href: "/tyn/collections/qurylym/" },
    { src: "/media/tyn/graphics-sheet.jpg", title: t("tyn.concept.s4t"), text: t("tyn.concept.s4d"), href: "/tyn/collections/asyqpa/" },
  ];
  return (
    <div className={s.page}>
      <PageHead kz="Концепция · AW26" title={t("tyn.conceptBook")} intro={t("tyn.concept.intro")} />
      <div className={cx("tyn-container", s.concept)}>
        {sheets.map((sh) => (
          <section key={sh.src} className={s.sheet}>
            <div className={s.sheetText}>
              <h2 className="tyn-display">{sh.title}</h2>
              <p>{sh.text}</p>
              <Link href={sh.href} className="tyn-link">{t("tyn.concept.shopLine")}</Link>
            </div>
            <div className={s.sheetImg}>
              <Img src={sh.src} alt={sh.title} />
            </div>
          </section>
        ))}
        <section className={s.mascots}>
          <OrnamentDivider className={s.divider} label={t("tyn.concept.characters")} />
          <div className={s.mascotGrid}>
            {[1, 2, 3].map((i) => <Img key={i} src={`/media/tyn/mascot-${i}.png`} alt={`${t("tyn.concept.characters")} ${i}`} />)}
          </div>
        </section>
      </div>
    </div>
  );
}
