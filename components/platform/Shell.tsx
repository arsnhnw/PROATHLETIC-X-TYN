"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { LangSwitch } from "@/components/shared/LangSwitch";
import { SearchOverlay } from "@/components/shared/SearchOverlay";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { useI18n } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";
import { SiteProvider } from "./SiteContext";
import { SiteFooter } from "./SiteFooter";
import s from "@/styles/shared/platform.module.css";

/** Header, search, bag and footer of the whole store. */
export function PlatformShell({ site, children }: { site: SiteSettings; children: ReactNode }) {
  const cart = useCart();
  const { t } = useI18n();
  const home = usePathname() === "/";
  const [search, setSearch] = useState(false);
  const overVideo = useOverVideo(home);
  return (
    <SiteProvider site={site}>
      <div className={s.root}>
        <a href="#main" className={s.skip}>{t("common.skip")}</a>
        <DemoNotice styles={s} />
        <header className={cx(s.header, home && s.headerHome, overVideo && s.headerOver)}>
          <div className={s.headerInner}>
            <Link href="/" className={s.mark} aria-label="TYN × PROATHLETIC">TYN <span>×</span> PROATHLETIC</Link>
            <div className={s.headRight}>
              {!home && <Link href="/#catalog" className={s.headLink}>{t("nav.catalog")}</Link>}
              <LangSwitch styles={s} />
              <button type="button" className={s.iconBtn} onClick={() => setSearch(true)} aria-label={t("search.title")}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="1.8" /></svg>
              </button>
              <button type="button" className={s.iconBtn} onClick={cart.open} aria-label={t("cart.ariaBag", { n: cart.count })}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M5 8h14l1 13H4L5 8zM8.5 8V6.5a3.5 3.5 0 017 0V8" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
                {cart.ready && cart.count > 0 && <b>{cart.count}</b>}
              </button>
            </div>
          </div>
        </header>
        <main id="main" className={s.main}>{children}</main>
        <SiteFooter />
        <SearchOverlay open={search} onClose={() => setSearch(false)} styles={s} />
        <CartDrawer styles={s} />
      </div>
    </SiteProvider>
  );
}

/** True while the first-screen video is behind the header (home page only). */
function useOverVideo(home: boolean) {
  const [over, setOver] = useState(home);
  useEffect(() => {
    if (!home) return setOver(false);
    const el = document.getElementById("hero");
    if (!el) return setOver(false);
    const check = () => setOver(el.getBoundingClientRect().bottom > 64);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [home]);
  return over;
}
