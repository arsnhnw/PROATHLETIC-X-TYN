"use client";

import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import { loc, useI18n } from "@/lib/i18n";
import type { Catalog, StoreSettings } from "@/lib/types";
import s from "@/styles/proathletic/pages.module.css";

function Head({ label, title, intro }: { label: string; title: string; intro?: string }) {
  return (
    <header className={s.head}>
      <div className="pa-container">
        <p className="pa-label">{label}</p>
        <h1 className={cx("pa-display", s.title)}>{title}</h1>
        {intro && <p className={s.intro}>{intro}</p>}
      </div>
    </header>
  );
}

export function PaCollectionsIndex({ catalog }: { catalog: Catalog }) {
  const { t, lang } = useI18n();
  return (
    <div className={s.page}>
      <Head label={t("pa.nav.sports")} title={t("pa.cols.title")} intro={t("pa.cols.intro")} />
      <div className={cx("pa-container", s.list)}>
        {catalog.collections.length === 0 && <p className={s.empty}>{t("tyn.cols.empty")}</p>}
        {catalog.collections.map((c, i) => (
          <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={cx(s.row, c.slug === "neon-protocol" && s.rowHot)}>
            <span className={s.num}>0{i + 1}</span>
            <div className={s.rowText}>
              <h2 className="pa-display">{loc(c, "name", lang)}</h2>
              <p className="pa-label">{loc(c, "subtitle", lang)} · {t("common.products", { n: catalog.products.filter((p) => p.collections.includes(c.slug)).length })}</p>
              <p className={s.desc}>{loc(c, "description", lang)}</p>
            </div>
            <div className={s.rowImg}><Img src={c.image_url} alt={loc(c, "name", lang)} /></div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PaAbout() {
  const { t } = useI18n();
  const pillars = [
    ["01", t("pa.about.p1t"), t("pa.about.p1d")],
    ["02", t("pa.about.p2t"), t("pa.about.p2d")],
    ["03", t("pa.about.p3t"), t("pa.about.p3d")],
  ];
  return (
    <div className={s.page}>
      <Head label={t("pa.about.label")} title={t("pa.about.title")} intro={t("pa.about.intro")} />
      <section className={cx("pa-container", s.pillars)}>
        {pillars.map(([n, title, d]) => (
          <article key={n}>
            <span className={s.num}>{n}</span>
            <h2 className="pa-display">{title}</h2>
            <p>{d}</p>
          </article>
        ))}
      </section>
      <section className={cx("pa-container", s.visual)}>
        <Img src="/media/pa/campaign-hero.svg" alt="PROATHLETIC Fight Camp" />
        <div>
          <p className="pa-label">{t("pa.about.sister")}</p>
          <h2 className="pa-display">{t("pa.about.partOf")}</h2>
          <p>{t("pa.about.sisterText")}</p>
          <div className={s.btns}>
            <Link href="/proathletic/shop/" className="pa-btn">{t("cart.shopPa")}</Link>
            <Link href="/tyn/" className="pa-btn pa-btn--outline">{t("pa.about.visitTyn")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PaContact({ settings }: { settings: StoreSettings }) {
  const { t } = useI18n();
  return (
    <div className={s.page}>
      <Head label={t("pa.footer.support")} title={t("pa.contact.title")} intro={t("pa.contact.intro")} />
      <section className={cx("pa-container", s.contact)}>
        <dl className={s.info}>
          <div><dt>{t("form.email")}</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>
          <div><dt>{t("form.phone")}</dt><dd>{settings.phone}</dd></div>
          <div><dt>{t("pa.contact.base")}</dt><dd>{settings.address}</dd></div>
          <div><dt>Instagram</dt><dd><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">{INSTAGRAM_HANDLE}</a></dd></div>
          <div><dt>{t("contact.hours")}</dt><dd>{t("contact.hoursValue")}</dd></div>
        </dl>
        <ContactForm brand="proathletic" styles={s} />
      </section>
    </div>
  );
}
