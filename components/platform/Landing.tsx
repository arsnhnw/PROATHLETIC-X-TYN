"use client";

import Link from "next/link";
import { PaLogo } from "@/components/proathletic/Logo";
import { TynLogo } from "@/components/tyn/Logo";
import { OrnamentBand, Shanyraq } from "@/components/tyn/Ornaments";
import { Img } from "@/components/shared/Img";
import { INSTAGRAM_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "@/components/shared/LangSwitch";
import s from "@/styles/shared/landing.module.css";

/** Platform entry: two doors, two worlds. Each half carries its own brand language. */
export function Landing() {
  const { t } = useI18n();
  return (
    <main className={s.root}>
      <h1 className="sr-only">TYN × PROATHLETIC</h1>
      <Link href="/tyn/" className={`${s.half} ${s.tyn}`}>
        <Img src="/media/tyn/graphic-social-club-model.jpg" alt="" className={s.bg} priority />
        <div className={s.tynContent}>
          <Shanyraq className={s.seal} />
          <TynLogo className={s.tynLogo} />
          <p className={s.tynKz}>{t("tyn.tagline")}</p>
          <span className={s.tynCta}>{t("landing.enter", { brand: "TYN" })} →</span>
        </div>
        <OrnamentBand className={s.tynBand} height={22} />
      </Link>
      <Link href="/proathletic/" className={`${s.half} ${s.pa}`}>
        <Img src="/media/pa/campaign-hero.svg" alt="" className={s.bg} priority />
        <div className={s.paContent}>
          <PaLogo className={s.paLogo} />
          <p className={s.paTag}>{t("landing.paTag")}</p>
          <span className={s.paCta}>{t("landing.enter", { brand: "PROATHLETIC" })} →</span>
        </div>
      </Link>
      <footer className={s.foot}>
        <span>{t("landing.foot")}</span>
        <LangSwitch styles={s} />
        <nav>
          <Link href="/shipping/">{t("nav.shipping")}</Link>
          <Link href="/returns/">{t("nav.returns")}</Link>
          <Link href="/faq/">{t("nav.faq")}</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
        </nav>
      </footer>
    </main>
  );
}
