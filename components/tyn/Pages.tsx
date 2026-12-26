"use client";

import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { useSite } from "@/components/platform/SiteContext";
import { useI18n } from "@/lib/i18n";
import { TynLogo } from "./Logo";
import { CornerHorn, OrnamentBand, OrnamentDivider, QoshqarMuiz, Shanyraq, TumarBorder } from "./Ornaments";
import s from "@/styles/tyn/pages.module.css";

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

export function TynContact() {
  const settings = useSite();
  const { t } = useI18n();
  return (
    <div className={s.page}>
      <PageHead kz="Байланыс" title={t("nav.contact")} intro={t("contact.intro")} />
      <section className={cx("tyn-container", s.contact)}>
        <div className={s.contactInfo}>
          <Shanyraq className={s.contactSeal} />
          <dl>
            {settings.contact_email && <div><dt>{t("form.email")}</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>}
            {settings.phone && <div><dt>{t("form.phone")}</dt><dd><a href={`tel:${(settings.phone ?? "").replace(/\s/g, "")}`}>{settings.phone}</a></dd></div>}
            {settings.address && <div><dt>{t("contact.studio")}</dt><dd>{settings.address}</dd></div>}
            {settings.instagram && <div><dt>Instagram</dt><dd><a href={settings.instagram} target="_blank" rel="noreferrer">@{settings.instagram.replace(/\/+$/, "").split("/").pop()}</a></dd></div>}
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
    { src: "/media/tyn/sheet-graphic.jpg", title: t("tyn.concept.s1t"), text: t("tyn.concept.s1d"), href: "/?view=tyn&collection=belgi#catalog" },
    { src: "/media/tyn/sheet-basic.jpg", title: t("tyn.concept.s2t"), text: t("tyn.concept.s2d"), href: "/?view=tyn&collection=kundelikti#catalog" },
    { src: "/media/tyn/sheet-construction.jpg", title: t("tyn.concept.s3t"), text: t("tyn.concept.s3d"), href: "/?view=tyn&collection=qurylym#catalog" },
    { src: "/media/tyn/graphics-sheet.jpg", title: t("tyn.concept.s4t"), text: t("tyn.concept.s4d"), href: "/?view=tyn&collection=asyqpa#catalog" },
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
