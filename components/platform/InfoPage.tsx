"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import s from "@/styles/shared/commerce.module.css";

function Shell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <article className={s.info}>
      <p className={s.eyebrow}>{t("nav.help")}</p>
      <h1 className={s.h1}>{title}</h1>
      <p className={s.lead}>{intro}</p>
      <div className={s.prose}>{children}</div>
      <nav className={s.infoNav}>
        <Link href="/shipping/">{t("nav.shipping")}</Link>
        <Link href="/returns/">{t("nav.returnsRefunds")}</Link>
        <Link href="/faq/">{t("nav.faq")}</Link>
        <a href="#contacts">{t("nav.contact")}</a>
      </nav>
    </article>
  );
}

export function ShippingPage() {
  const { t } = useI18n();
  return (
    <Shell title={t("nav.shipping")} intro={t("ship.intro")}>
      <h2>{t("ship.how")}</h2>
      <ol>
        <li>{t("ship.s1")}</li>
        <li>{t("ship.s2")}</li>
        <li>{t("ship.s3")}</li>
      </ol>
    </Shell>
  );
}

export function ReturnsPage() {
  const { t } = useI18n();
  return (
    <Shell title={t("nav.returnsRefunds")} intro={t("ret.intro")}>
      <h2>{t("ret.windows")}</h2>
      <ul>
        <li><b>TYN</b> — {t("ret.tyn")}</li>
        <li><b>PROATHLETIC</b> — {t("ret.pa")}</li>
      </ul>
      <h2>{t("ret.how")}</h2>
      <ol>
        <li>{t("ret.s1")}</li>
        <li>{t("ret.s2")}</li>
        <li>{t("ret.s3")}</li>
      </ol>
      <h2>{t("ret.refunds")}</h2>
      <p>{t("ret.refundsText")}</p>
      <h2>{t("ret.not")}</h2>
      <p>{t("ret.notText")}</p>
      <h2>{t("ret.exchanges")}</h2>
      <p>{t("ret.exchangesText")}</p>
    </Shell>
  );
}

export function FaqPage() {
  const { t } = useI18n();
  return (
    <Shell title={t("faq.title")} intro={t("faq.intro")}>
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <details key={i}>
          <summary>{t(`faq.q${i}`)}</summary>
          <p>{t(`faq.a${i}`)}</p>
        </details>
      ))}
    </Shell>
  );
}
