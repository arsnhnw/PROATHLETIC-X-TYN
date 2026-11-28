"use client";

import Link from "next/link";
import { NewsletterForm } from "@/components/shared/NewsletterForm";
import { INSTAGRAM_URL } from "@/lib/config";
import { loc, useI18n } from "@/lib/i18n";
import type { Category, Collection, StoreSettings } from "@/lib/types";
import { PaLogo } from "./Logo";
import s from "@/styles/proathletic/footer.module.css";

export function PaFooter({ categories, collections, settings }: { categories: Category[]; collections: Collection[]; settings: StoreSettings }) {
  const { t, lang } = useI18n();
  return (
    <footer className={s.footer}>
      {settings.sections.newsletter && (
        <section className={s.join}>
          <div className={s.joinInner}>
            <h2 className={s.joinTitle}>{t("pa.news.title")}</h2>
            <div>
              <p className={s.joinText}>{t("pa.news.text")}</p>
              <NewsletterForm brand="proathletic" styles={s} button="news.signUp" placeholder="news.yourEmail" />
            </div>
          </div>
        </section>
      )}
      <div className={s.main}>
        <div className={s.brand}>
          <PaLogo />
          <p>{t("pa.footer.about")}</p>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={s.social}>Instagram ↗</a>
        </div>
        <nav className={s.cols} aria-label={t("common.footer")}>
          <div>
            <p className={s.head}>{t("nav.shop")}</p>
            <Link href="/proathletic/new-arrivals/">{t("pa.nav.newArrivals")}</Link>
            <Link href="/proathletic/best-sellers/">{t("nav.bestSellers")}</Link>
            {categories.map((c) => <Link key={c.id} href={`/proathletic/categories/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
          </div>
          <div>
            <p className={s.head}>{t("pa.nav.sports")}</p>
            {collections.map((c) => <Link key={c.id} href={`/proathletic/collections/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
          </div>
          <div>
            <p className={s.head}>{t("pa.footer.support")}</p>
            <Link href="/shipping/">{t("nav.shipping")}</Link>
            <Link href="/returns/">{t("nav.returns")}</Link>
            <Link href="/faq/">{t("nav.faq")}</Link>
            <Link href="/proathletic/contact/">{t("nav.contact")}</Link>
          </div>
          <div>
            <p className={s.head}>{t("pa.footer.company")}</p>
            <Link href="/proathletic/about/">{t("nav.about")}</Link>
            <Link href="/tyn/">TYN ↗</Link>
            <Link href="/">TYN × PROATHLETIC</Link>
          </div>
        </nav>
      </div>
      <p className={s.giant} aria-hidden>PROATHLETIC</p>
      <div className={s.bottom}>
        <span>© {new Date().getFullYear()} PROATHLETIC · {settings.address}</span>
        <span>{settings.contact_email}</span>
        <span>{t("common.pricesIn")}</span>
      </div>
    </footer>
  );
}
