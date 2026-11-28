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
        <Link href="/tyn/contact/">{t("nav.contact")} TYN</Link>
        <Link href="/proathletic/contact/">{t("nav.contact")} PROATHLETIC</Link>
      </nav>
    </article>
  );
}

export function ShippingPage() {
  const { t } = useI18n();
  return (
    <Shell title={t("nav.shipping")} intro={t("ship.intro")}>
      <h2>{t("ship.times")}</h2>
      <table>
        <thead><tr><th>{t("ship.dest")}</th><th>{t("ship.time")}</th><th>{t("ship.cost")}</th></tr></thead>
        <tbody>
          <tr><td>{t("ship.r1")}</td><td>{t("ship.r1t")}</td><td>2 000 ₸</td></tr>
          <tr><td>{t("ship.r2")}</td><td>{t("ship.r2t")}</td><td>2 000 ₸</td></tr>
          <tr><td>{t("ship.r3")}</td><td>—</td><td>{t("common.free")}</td></tr>
        </tbody>
      </table>
      <h2>{t("ship.dispatch")}</h2>
      <p>{t("ship.dispatchText")}</p>
      <h2>{t("ship.oneBag")}</h2>
      <p>{t("ship.oneBagText")}</p>
      <h2>{t("ship.intl")}</h2>
      <p>{t("ship.intlText")}</p>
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
