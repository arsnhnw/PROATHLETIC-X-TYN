"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { useCart } from "@/lib/cart/CartContext";
import { INSTAGRAM_URL } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "@/components/shared/LangSwitch";
import s from "@/styles/shared/platform.module.css";

/** Neutral chrome for cross-brand pages: bag, checkout, search, help. */
export function PlatformShell({ children }: { children: ReactNode }) {
  const cart = useCart();
  const { t } = useI18n();
  return (
    <div className={s.root}>
      <DemoNotice styles={s} />
      <header className={s.header}>
        <div className={s.headerInner}>
          <Link href="/" className={s.mark}>TYN <span>×</span> PROATHLETIC</Link>
          <nav className={s.brands} aria-label={t("common.brands")}>
            <Link href="/tyn/" className={s.toTyn}>TYN</Link>
            <Link href="/proathletic/" className={s.toPa}>PROATHLETIC</Link>
          </nav>
          <div className={s.headRight}>
            <LangSwitch styles={s} />
            <button type="button" className={s.bag} onClick={cart.open} aria-label={t("cart.ariaBag", { n: cart.count })}>
              {t("cart.bag")} <b>{cart.ready ? cart.count : 0}</b>
            </button>
          </div>
        </div>
      </header>
      <main id="main" className={s.main}>{children}</main>
      <footer className={s.footer}>
        <div className={s.footerInner}>
          <span>© {new Date().getFullYear()} TYN × PROATHLETIC · {t("common.almaty")}</span>
          <nav>
            <Link href="/shipping/">{t("nav.shipping")}</Link>
            <Link href="/returns/">{t("nav.returns")}</Link>
            <Link href="/faq/">{t("nav.faq")}</Link>
            <Link href="/tyn/contact/">{t("nav.contact")}</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          </nav>
        </div>
      </footer>
      <CartDrawer styles={s} freeShippingThreshold={30000} />
    </div>
  );
}
