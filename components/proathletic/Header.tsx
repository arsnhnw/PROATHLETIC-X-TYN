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
import { PaLogo } from "./Logo";
import s from "@/styles/proathletic/header.module.css";
import d from "@/styles/proathletic/overlays.module.css";

type Menu = "shop" | "sport" | null;

export function PaHeader({ categories, collections, announcements }: { categories: Category[]; collections: Collection[]; announcements: string[] }) {
  const [menu, setMenu] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const cart = useCart();
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const limited = collections.find((c) => c.slug === "neon-protocol");
  const sports = collections.filter((c) => c.slug !== "neon-protocol");

  useEffect(() => {
    setMenu(null);
    setMobile(false);
  }, [pathname]);
  const closeAll = useCallback(() => {
    setMenu(null);
    setMobile(false);
  }, []);
  useEscape(closeAll, menu !== null || mobile);
  useLockBody(mobile);
  const open = (m: Menu) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(m), 80);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(null), 150);
  };
  const ticker = [...announcements, ...announcements];

  return (
    <>
      <div className={s.ticker} role="region" aria-label="Announcements">
        <div className={s.tickerTrack} aria-hidden>
          {ticker.map((a, i) => <span key={i}>{a}<i>///</i></span>)}
        </div>
        <p className="sr-only">{announcements.join(". ")}</p>
      </div>

      <header className={s.header} onMouseLeave={leave}>
        <div className={s.bar}>
          <button type="button" className={s.burger} aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile(true)}>
            <span /><span /><span />
          </button>
          <Link href="/proathletic/" className={s.logo} aria-label="PROATHLETIC home"><PaLogo /></Link>

          <nav className={s.nav} aria-label="PROATHLETIC main">
            <ul>
              <li onMouseEnter={() => open("shop")}>
                <Link href="/proathletic/shop/" className={cx(s.navLink, menu === "shop" && s.navOn)} aria-expanded={menu === "shop"} onFocus={() => setMenu("shop")}>Shop</Link>
              </li>
              <li onMouseEnter={() => open("sport")}>
                <Link href="/proathletic/collections/" className={cx(s.navLink, menu === "sport" && s.navOn)} aria-expanded={menu === "sport"} onFocus={() => setMenu("sport")}>Sports</Link>
              </li>
              <li onMouseEnter={() => open(null)}><Link href="/proathletic/new-arrivals/" className={s.navLink}>New</Link></li>
              <li onMouseEnter={() => open(null)}><Link href="/proathletic/best-sellers/" className={s.navLink}>Best sellers</Link></li>
              {limited && (
                <li onMouseEnter={() => open(null)}><Link href={`/proathletic/collections/${limited.slug}/`} className={cx(s.navLink, s.navHot)}>{limited.name}</Link></li>
              )}
              <li onMouseEnter={() => open(null)}><Link href="/proathletic/about/" className={s.navLink}>About</Link></li>
            </ul>
          </nav>

          <div className={s.actions}>
            <Link href="/tyn/" className={s.switch} title="Switch to TYN">
              <span>Switch to</span> <b>TYN</b>
            </Link>
            <button type="button" className={s.icon} aria-label="Search" onClick={() => setSearch(true)}>
              <svg viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M20 20l-4.8-4.8" /></svg>
            </button>
            <button type="button" className={s.icon} aria-label={`Bag, ${cart.count} items`} onClick={cart.open}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M4 7h16l-1.5 13h-13z" /><path d="M8.5 7V5.5a3.5 3.5 0 017 0V7" /></svg>
              {cart.ready && cart.count > 0 && <span className={s.badge}>{cart.count}</span>}
            </button>
          </div>
        </div>

        <div className={cx(s.mega, menu && s.megaOpen)} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={leave}>
          {menu === "shop" && (
            <div className={s.megaInner}>
              <div className={s.megaCol}>
                <p className={s.megaHead}>Featured</p>
                <Link href="/proathletic/new-arrivals/">New arrivals</Link>
                <Link href="/proathletic/best-sellers/">Best sellers</Link>
                <Link href="/proathletic/shop/">Shop all</Link>
                <Link href="/proathletic/sale/" className={s.megaHot}>Sale</Link>
              </div>
              <div className={s.megaCol}>
                <p className={s.megaHead}>Category</p>
                {categories.map((c) => <Link key={c.id} href={`/proathletic/categories/${c.slug}/`}>{c.name}</Link>)}
              </div>
              <div className={s.megaTiles}>
                {sports.slice(0, 3).map((c, i) => (
                  <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={s.megaTile}>
                    <Img src={c.image_url} alt={c.name} />
                    <span className={s.megaNum}>0{i + 1}</span>
                    <span className={s.megaName}>{c.name}<small>{c.subtitle}</small></span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {menu === "sport" && (
            <div className={cx(s.megaInner, s.megaSports)}>
              {collections.map((c, i) => (
                <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={cx(s.megaTile, c.slug === "neon-protocol" && s.megaTileHot)}>
                  <Img src={c.image_url} alt={c.name} />
                  <span className={s.megaNum}>0{i + 1}</span>
                  <span className={s.megaName}>{c.name}<small>{c.subtitle}</small></span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className={cx(d.drawerRoot, mobile && d.drawerOpen)} aria-hidden={!mobile}>
        <div className={d.drawerOverlay} onClick={() => setMobile(false)} />
        <nav className={d.drawerPanel} aria-label="PROATHLETIC mobile">
          <div className={d.drawerHead}>
            <PaLogo />
            <button type="button" onClick={() => setMobile(false)} aria-label="Close menu">✕</button>
          </div>
          <ul className={d.bigNav}>
            <li><Link href="/proathletic/shop/">Shop all</Link></li>
            <li><Link href="/proathletic/new-arrivals/">New</Link></li>
            <li><Link href="/proathletic/best-sellers/">Best sellers</Link></li>
            {limited && <li><Link href={`/proathletic/collections/${limited.slug}/`} className={d.hot}>{limited.name}</Link></li>}
            <li><Link href="/proathletic/sale/">Sale</Link></li>
          </ul>
          <p className={d.drawerLabel}>Sports</p>
          <div className={d.chips}>
            {sports.map((c) => <Link key={c.id} href={`/proathletic/collections/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <p className={d.drawerLabel}>Category</p>
          <div className={d.chips}>
            {categories.map((c) => <Link key={c.id} href={`/proathletic/categories/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <div className={d.drawerFoot}>
            <Link href="/proathletic/about/">About</Link>
            <Link href="/proathletic/contact/">Contact</Link>
            <Link href="/shipping/">Shipping</Link>
            <Link href="/returns/">Returns</Link>
            <Link href="/faq/">FAQ</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          </div>
          <Link href="/tyn/" className={d.switchTyn}>Switch to TYN →</Link>
        </nav>
      </div>

      <SearchOverlay open={search} onClose={() => setSearch(false)} styles={d} brand="proathletic" suggestions={["Shorts", "Hoodie", "Leggings", "Gloves", "Run", "Neon"]} placeholder="Search gear" />
    </>
  );
}
