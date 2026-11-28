"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Img } from "@/components/shared/Img";
import { SearchOverlay } from "@/components/shared/SearchOverlay";
import { cx } from "@/components/shared/types";
import { useCart } from "@/lib/cart/CartContext";
import { INSTAGRAM_URL } from "@/lib/config";
import { useEscape, useLockBody } from "@/lib/hooks";
import { loc, useI18n } from "@/lib/i18n";
import { LangSwitch } from "@/components/shared/LangSwitch";
import type { Category, Collection } from "@/lib/types";
import { TynLogo } from "./Logo";
import { OrnamentBand, QoshqarMuiz, Shanyraq } from "./Ornaments";
import s from "@/styles/tyn/header.module.css";
import d from "@/styles/tyn/overlays.module.css";

type Menu = "shop" | "collections" | "story" | null;

interface Props {
  categories: Category[];
  collections: Collection[];
  announcements: string[];
}

/** Kazakh meaning of each seed collection name (i18n key per slug). */
const MEANINGS: Record<string, string> = { belgi: "tyn.mean.belgi", kundelikti: "tyn.mean.kundelikti", qurylym: "tyn.mean.qurylym", asyqpa: "tyn.mean.asyqpa", dala: "tyn.mean.dala" };

export function TynHeader({ categories, collections, announcements }: Props) {
  const [menu, setMenu] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [msg, setMsg] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const cart = useCart();
  const { t, lang } = useI18n();
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setMenu(null);
    setMobile(false);
  }, [pathname]);
  useEffect(() => {
    if (announcements.length < 2) return;
    const t = setInterval(() => setMsg((m) => (m + 1) % announcements.length), 4500);
    return () => clearInterval(t);
  }, [announcements.length]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const closeAll = useCallback(() => {
    setMenu(null);
    setMobile(false);
  }, []);
  useEscape(closeAll, menu !== null || mobile);
  useLockBody(mobile);

  const openMenu = (m: Menu) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(m), 90);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(null), 160);
  };

  const navItem = (key: Exclude<Menu, null>, label: string, href: string) => (
    <li onMouseEnter={() => openMenu(key)} onMouseLeave={leave}>
      <Link href={href} className={cx(s.navLink, menu === key && s.navActive)} aria-expanded={menu === key} aria-haspopup="true" onFocus={() => setMenu(key)}>
        {label}
      </Link>
    </li>
  );

  return (
    <>
      <div className={s.announce} role="region" aria-label={t("common.announcements")}>
        <div className={s.announceInner}>
          <span className={s.announceSide}>KZ · ₸ KZT</span>
          <p key={msg} className={s.announceMsg}>
            <QoshqarMuiz className={s.announceIcon} />
            {announcements[msg] ?? ""}
          </p>
          <a className={s.announceSide} href={INSTAGRAM_URL} target="_blank" rel="noreferrer">@pro.tyn.kz</a>
        </div>
      </div>

      <header className={cx(s.header, (scrolled || menu) && s.scrolled)} onMouseLeave={leave}>
        <div className={s.bar}>
          <button type="button" className={s.burger} aria-label={t("nav.openMenu")} aria-expanded={mobile} onClick={() => setMobile(true)}>
            <span /><span />
          </button>

          <nav aria-label="TYN main" className={s.nav}>
            <ul>
              {navItem("shop", t("nav.shop"), "/tyn/shop/")}
              {navItem("collections", t("nav.collections"), "/tyn/collections/")}
              <li><Link href="/tyn/new-arrivals/" className={s.navLink} onMouseEnter={() => openMenu(null)}>{t("nav.newIn")}</Link></li>
              <li><Link href="/tyn/best-sellers/" className={s.navLink} onMouseEnter={() => openMenu(null)}>{t("nav.bestSellers")}</Link></li>
              {navItem("story", t("nav.story"), "/tyn/about/")}
            </ul>
          </nav>

          <Link href="/tyn/" className={s.logo} aria-label="TYN">
            <TynLogo />
          </Link>

          <div className={s.actions}>
            <LangSwitch styles={s} />
            <div className={s.switch} role="group" aria-label={t("nav.switchBrand")}>
              <span className={s.switchOn} aria-current="true">TYN</span>
              <Link href="/proathletic/" className={s.switchOff}>PROATHLETIC</Link>
            </div>
            <button type="button" className={s.icon} aria-label={t("search.title")} onClick={() => setSearch(true)}>
              <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
            </button>
            <a className={cx(s.icon, s.hideSm)} href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="TYN on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" /></svg>
            </a>
            <button type="button" className={s.icon} aria-label={t("cart.ariaBag", { n: cart.count })} onClick={cart.open}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 016 0V8" /></svg>
              {cart.ready && cart.count > 0 && <span className={s.badge}>{cart.count}</span>}
            </button>
          </div>
        </div>

        {/* ---- mega menus ---- */}
        <div className={cx(s.mega, menu && s.megaOpen)} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={leave}>
          {menu === "shop" && (
            <div className={s.megaInner}>
              <div className={s.megaCol}>
                <p className={s.megaHead}>{t("nav.shop")}</p>
                <Link href="/tyn/shop/">{t("nav.allProducts")}</Link>
                <Link href="/tyn/new-arrivals/">{t("nav.newIn")}</Link>
                <Link href="/tyn/best-sellers/">{t("nav.bestSellers")}</Link>
                <Link href="/tyn/sale/" className={s.megaSale}>{t("nav.sale")}</Link>
              </div>
              <div className={s.megaCol}>
                <p className={s.megaHead}>{t("nav.categories")}</p>
                {categories.map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
              </div>
              <div className={s.megaCol}>
                <p className={s.megaHead}>{t("nav.collections")}</p>
                {collections.map((c) => (
                  <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>
                    {loc(c, "name", lang)} <small>{MEANINGS[c.slug] ? t(MEANINGS[c.slug]) : loc(c, "subtitle", lang)}</small>
                  </Link>
                ))}
              </div>
              <div className={s.megaFeature}>
                {collections.slice(0, 2).map((c) => (
                  <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={s.megaTile}>
                    <Img src={c.image_url} alt={c.name} />
                    <span>{loc(c, "name", lang)}<small>{loc(c, "subtitle", lang)}</small></span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {menu === "collections" && (
            <div className={cx(s.megaInner, s.megaCollections)}>
              {collections.map((c) => (
                <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={s.megaTile}>
                  <Img src={c.image_url} alt={c.name} />
                  <span>{loc(c, "name", lang)}<small>{MEANINGS[c.slug] ? t(MEANINGS[c.slug]) : loc(c, "subtitle", lang)}</small></span>
                </Link>
              ))}
            </div>
          )}
          {menu === "story" && (
            <div className={cx(s.megaInner, s.megaStory)}>
              <Shanyraq className={s.megaSeal} />
              <div className={s.megaCol}>
                <p className={s.megaHead}>{t("tyn.house")}</p>
                <Link href="/tyn/about/">{t("tyn.aboutTyn")}</Link>
                <Link href="/tyn/concept/">{t("tyn.conceptBook")}</Link>
                <Link href="/tyn/contact/">{t("nav.contact")}</Link>
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram @pro.tyn.kz</a>
              </div>
              <blockquote className={s.megaQuote}>
                “{t("tyn.quote")}”
              </blockquote>
            </div>
          )}
          <OrnamentBand className={s.megaBand} height={18} />
        </div>
      </header>

      {/* ---- mobile drawer ---- */}
      <div className={cx(d.drawerRoot, mobile && d.drawerOpen)} aria-hidden={!mobile}>
        <div className={d.drawerOverlay} onClick={() => setMobile(false)} />
        <nav className={d.drawerPanel} aria-label="TYN">
          <div className={d.drawerHead}>
            <TynLogo className={d.drawerLogo} />
            <button type="button" onClick={() => setMobile(false)} aria-label={t("common.close")}>✕</button>
          </div>
          <div className={d.drawerBrands}>
            <span aria-current="true">TYN</span>
            <Link href="/proathletic/">PROATHLETIC</Link>
          </div>
          <LangSwitch styles={d} />
          <details className={d.acc} open>
            <summary>{t("nav.shop")}</summary>
            <Link href="/tyn/shop/">{t("nav.allProducts")}</Link>
            <Link href="/tyn/new-arrivals/">{t("nav.newIn")}</Link>
            <Link href="/tyn/best-sellers/">{t("nav.bestSellers")}</Link>
            <Link href="/tyn/sale/">{t("nav.sale")}</Link>
            {categories.map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{loc(c, "name", lang)}</Link>)}
          </details>
          <details className={d.acc}>
            <summary>{t("nav.collections")}</summary>
            {collections.map((c) => <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>{loc(c, "name", lang)} <small>{loc(c, "subtitle", lang)}</small></Link>)}
          </details>
          <details className={d.acc}>
            <summary>{t("nav.story")}</summary>
            <Link href="/tyn/about/">{t("tyn.aboutTyn")}</Link>
            <Link href="/tyn/concept/">{t("tyn.conceptBook")}</Link>
            <Link href="/tyn/contact/">{t("nav.contact")}</Link>
          </details>
          <div className={d.drawerFoot}>
            <Link href="/shipping/">{t("nav.shipping")}</Link>
            <Link href="/returns/">{t("nav.returns")}</Link>
            <Link href="/faq/">{t("nav.faq")}</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          </div>
          <OrnamentBand className={d.drawerBand} height={20} />
        </nav>
      </div>

      <SearchOverlay open={search} onClose={() => setSearch(false)} styles={d} brand="tyn" suggestions={t("tyn.searchSuggest").split("|")} placeholder="tyn.searchPlaceholder" />
    </>
  );
}
