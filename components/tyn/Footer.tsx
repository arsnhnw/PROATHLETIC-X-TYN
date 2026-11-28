"use client";

import Link from "next/link";
import { NewsletterForm } from "@/components/shared/NewsletterForm";
import { INSTAGRAM_URL } from "@/lib/config";
import { loc, useI18n } from "@/lib/i18n";
import type { Category, Collection, StoreSettings } from "@/lib/types";
import { TynLogo } from "./Logo";
import { OrnamentBand, Shanyraq } from "./Ornaments";
import s from "@/styles/tyn/footer.module.css";

export function TynFooter({ categories, collections, settings }: { categories: Category[]; collections: Collection[]; settings: StoreSettings }) {
  const { t, lang } = useI18n();
  return (
    <footer className={s.footer}>
      <OrnamentBand className={s.band} height={26} />
      <div className={s.top}>
        {settings.sections.newsletter !== false ? (
          <div className={s.newsletter}>
            <p className="tyn-eyebrow" style={{ color: "var(--tyn-gold-soft)" }}>{t("tyn.news.eyebrow")}</p>
            <h2 className={s.newsTitle}>{t("tyn.news.title")}</h2>
            <p className={s.newsText}>{t("tyn.news.text")}</p>
            <NewsletterForm brand="tyn" styles={s} button="news.join" />
          </div>
        ) : <div />}
        <nav className={s.cols} aria-label={t("common.footer")}>
          <div>
            <p className={s.head}>{t("nav.shop")}</p>
            <Link href="/tyn/shop/">{t("nav.allProducts")}</Link>
            <Link href="/tyn/new-arrivals/">{t("nav.newIn")}</Link>
            <Link href="/tyn/best-sellers/">{t("nav.bestSellers")}</Link>
            {categories.slice(0, 4).map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
          </div>
          <div>
            <p className={s.head}>{t("nav.collections")}</p>
            {collections.map((c) => <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
          </div>
          <div>
            <p className={s.head}>{t("nav.help")}</p>
            <Link href="/shipping/">{t("nav.shipping")}</Link>
            <Link href="/returns/">{t("nav.returnsRefunds")}</Link>
            <Link href="/faq/">{t("nav.faq")}</Link>
            <Link href="/tyn/contact/">{t("nav.contact")}</Link>
            <Link href="/cart/">{t("cart.title")}</Link>
          </div>
          <div>
            <p className={s.head}>TYN</p>
            <Link href="/tyn/about/">{t("tyn.ourStory")}</Link>
            <Link href="/tyn/concept/">{t("tyn.conceptBook")}</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
            <Link href="/proathletic/">PROATHLETIC →</Link>
          </div>
        </nav>
      </div>
      <div className={s.brandRow}>
        <TynLogo className={s.bigLogo} />
        <Shanyraq className={s.seal} />
      </div>
      <div className={s.bottom}>
        <span>© {new Date().getFullYear()} TYN · {settings.address ?? t("common.almaty")}</span>
        <span>{settings.contact_email} · {settings.phone}</span>
        <span>{t(settings.tax_included ? "common.pricesInclVat" : "common.pricesExclVat")}</span>
      </div>
    </footer>
  );
}
