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

const MEANINGS: Record<string, string> = {
  belgi: "белгі — sign",
  kundelikti: "күнделікті — everyday",
  qurylym: "құрылым — structure",
  asyqpa: "асықпа — don't rush",
  dala: "дала — steppe",
};

export function TynHeader({ categories, collections, announcements }: Props) {
  const [menu, setMenu] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [msg, setMsg] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const cart = useCart();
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
      <div className={s.announce} role="region" aria-label="Announcements">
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
          <button type="button" className={s.burger} aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile(true)}>
            <span /><span />
          </button>

          <nav aria-label="TYN main" className={s.nav}>
            <ul>
              {navItem("shop", "Shop", "/tyn/shop/")}
              {navItem("collections", "Collections", "/tyn/collections/")}
              <li><Link href="/tyn/new-arrivals/" className={s.navLink} onMouseEnter={() => openMenu(null)}>New in</Link></li>
              <li><Link href="/tyn/best-sellers/" className={s.navLink} onMouseEnter={() => openMenu(null)}>Best sellers</Link></li>
              {navItem("story", "Story", "/tyn/about/")}
            </ul>
          </nav>

          <Link href="/tyn/" className={s.logo} aria-label="TYN home">
            <TynLogo />
          </Link>

          <div className={s.actions}>
            <div className={s.switch} role="group" aria-label="Switch brand">
              <span className={s.switchOn} aria-current="true">TYN</span>
              <Link href="/proathletic/" className={s.switchOff}>PROATHLETIC</Link>
            </div>
            <button type="button" className={s.icon} aria-label="Search" onClick={() => setSearch(true)}>
              <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>
            </button>
            <a className={cx(s.icon, s.hideSm)} href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="TYN on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" /></svg>
            </a>
            <button type="button" className={s.icon} aria-label={`Bag, ${cart.count} items`} onClick={cart.open}>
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
                <p className={s.megaHead}>Shop</p>
                <Link href="/tyn/shop/">All products</Link>
                <Link href="/tyn/new-arrivals/">New in</Link>
                <Link href="/tyn/best-sellers/">Best sellers</Link>
                <Link href="/tyn/sale/" className={s.megaSale}>Sale</Link>
              </div>
              <div className={s.megaCol}>
                <p className={s.megaHead}>Categories</p>
                {categories.map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{c.name}</Link>)}
              </div>
              <div className={s.megaCol}>
                <p className={s.megaHead}>Collections</p>
                {collections.map((c) => (
                  <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>
                    {c.name} <small>{MEANINGS[c.slug] ?? c.subtitle}</small>
                  </Link>
                ))}
              </div>
              <div className={s.megaFeature}>
                {collections.slice(0, 2).map((c) => (
                  <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={s.megaTile}>
                    <Img src={c.image_url} alt={c.name} />
                    <span>{c.name}<small>{c.subtitle}</small></span>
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
                  <span>{c.name}<small>{MEANINGS[c.slug] ?? c.subtitle}</small></span>
                </Link>
              ))}
            </div>
          )}
          {menu === "story" && (
            <div className={cx(s.megaInner, s.megaStory)}>
              <Shanyraq className={s.megaSeal} />
              <div className={s.megaCol}>
                <p className={s.megaHead}>The house of TYN</p>
                <Link href="/tyn/about/">About TYN</Link>
                <Link href="/tyn/concept/">Concept book AW26</Link>
                <Link href="/tyn/contact/">Contact</Link>
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram @pro.tyn.kz</a>
              </div>
              <blockquote className={s.megaQuote}>
                “Тың — fresh, untouched ground. Clothes for people who carry the steppe inside them.”
              </blockquote>
            </div>
          )}
          <OrnamentBand className={s.megaBand} height={18} />
        </div>
      </header>

      {/* ---- mobile drawer ---- */}
      <div className={cx(d.drawerRoot, mobile && d.drawerOpen)} aria-hidden={!mobile}>
        <div className={d.drawerOverlay} onClick={() => setMobile(false)} />
        <nav className={d.drawerPanel} aria-label="TYN mobile">
          <div className={d.drawerHead}>
            <TynLogo className={d.drawerLogo} />
            <button type="button" onClick={() => setMobile(false)} aria-label="Close menu">✕</button>
          </div>
          <div className={d.drawerBrands}>
            <span aria-current="true">TYN</span>
            <Link href="/proathletic/">PROATHLETIC</Link>
          </div>
          <details className={d.acc} open>
            <summary>Shop</summary>
            <Link href="/tyn/shop/">All products</Link>
            <Link href="/tyn/new-arrivals/">New in</Link>
            <Link href="/tyn/best-sellers/">Best sellers</Link>
            <Link href="/tyn/sale/">Sale</Link>
            {categories.map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{c.name}</Link>)}
          </details>
          <details className={d.acc}>
            <summary>Collections</summary>
            {collections.map((c) => <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>{c.name} <small>{c.subtitle}</small></Link>)}
          </details>
          <details className={d.acc}>
            <summary>Story</summary>
            <Link href="/tyn/about/">About TYN</Link>
            <Link href="/tyn/concept/">Concept book</Link>
            <Link href="/tyn/contact/">Contact</Link>
          </details>
          <div className={d.drawerFoot}>
            <Link href="/shipping/">Shipping</Link>
            <Link href="/returns/">Returns</Link>
            <Link href="/faq/">FAQ</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          </div>
          <OrnamentBand className={d.drawerBand} height={20} />
        </nav>
      </div>

      <SearchOverlay open={search} onClose={() => setSearch(false)} styles={d} brand="tyn" suggestions={["Tee", "Hoodie", "TEREŇ", "Wide pants", "Cap", "Belgi"]} placeholder="Search TYN — tees, hoodies, BELGI…" />
    </>
  );
}
