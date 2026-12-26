"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { siteWhatsAppNumber } from "@/lib/whatsapp";
import { useSite } from "./SiteContext";
import s from "@/styles/shared/platform.module.css";

/** Contacts, social links and a one-line footer. */
export function SiteFooter() {
  const site = useSite();
  const { t } = useI18n();
  const wa = siteWhatsAppNumber(site);
  const social = [["Instagram", site.instagram], ["TikTok", site.tiktok], ["YouTube", site.youtube]].filter((x): x is [string, string] => !!x[1]);
  return (
    <footer className={s.footer} id="contacts">
      <div className={s.footerTop}>
        <section>
          <h2>{t("nav.contact")}</h2>
          <ul>
            {site.phone && <li><a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`}>{site.phone}</a></li>}
            {wa && <li><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>}
            {site.contact_email && <li><a href={`mailto:${site.contact_email}`}>{site.contact_email}</a></li>}
            {site.address && <li>{site.address}</li>}
          </ul>
        </section>
        {social.length > 0 && (
          <section>
            <h2>{t("site.social")}</h2>
            <ul>{social.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul>
          </section>
        )}
        <section>
          <h2>{t("nav.help")}</h2>
          <ul>
            <li><Link href="/shipping/">{t("nav.shipping")}</Link></li>
            <li><Link href="/returns/">{t("nav.returnsRefunds")}</Link></li>
            <li><Link href="/faq/">{t("nav.faq")}</Link></li>
          </ul>
        </section>
        <section>
          <h2>{t("common.brands")}</h2>
          <ul>
            <li><Link href="/tyn/about/">TYN</Link></li>
            <li><Link href="/proathletic/about/">PROATHLETIC</Link></li>
          </ul>
        </section>
      </div>
      <p className={s.footerInner}>© {new Date().getFullYear()} TYN × PROATHLETIC</p>
    </footer>
  );
}
