"use client";

import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { useSite } from "@/components/platform/SiteContext";
import { useI18n } from "@/lib/i18n";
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
            <Link href="/?view=proathletic#catalog" className="pa-btn">{t("cart.shopPa")}</Link>
            <Link href="/?view=tyn#catalog" className="pa-btn pa-btn--outline">{t("pa.about.visitTyn")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PaContact() {
  const settings = useSite();
  const { t } = useI18n();
  return (
    <div className={s.page}>
      <Head label={t("pa.footer.support")} title={t("pa.contact.title")} intro={t("pa.contact.intro")} />
      <section className={cx("pa-container", s.contact)}>
        <dl className={s.info}>
          {settings.contact_email && <div><dt>{t("form.email")}</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>}
          {settings.phone && <div><dt>{t("form.phone")}</dt><dd>{settings.phone}</dd></div>}
          {settings.address && <div><dt>{t("pa.contact.base")}</dt><dd>{settings.address}</dd></div>}
          {settings.instagram && <div><dt>Instagram</dt><dd><a href={settings.instagram} target="_blank" rel="noreferrer">@{settings.instagram.replace(/\/+$/, "").split("/").pop()}</a></dd></div>}
          <div><dt>{t("contact.hours")}</dt><dd>{t("contact.hoursValue")}</dd></div>
        </dl>
        <ContactForm brand="proathletic" styles={s} />
      </section>
    </div>
  );
}
