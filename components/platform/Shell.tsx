"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { useCart } from "@/lib/cart/CartContext";
import { INSTAGRAM_URL } from "@/lib/config";
import s from "@/styles/shared/platform.module.css";

/** Neutral chrome for cross-brand pages: bag, checkout, search, help. */
export function PlatformShell({ children }: { children: ReactNode }) {
  const cart = useCart();
  return (
    <div className={s.root}>
      <DemoNotice styles={s} />
      <header className={s.header}>
        <div className={s.headerInner}>
          <Link href="/" className={s.mark}>TYN <span>×</span> PROATHLETIC</Link>
          <nav className={s.brands} aria-label="Brands">
            <Link href="/tyn/" className={s.toTyn}>TYN</Link>
            <Link href="/proathletic/" className={s.toPa}>PROATHLETIC</Link>
          </nav>
          <button type="button" className={s.bag} onClick={cart.open} aria-label={`Bag, ${cart.count} items`}>
            Bag <b>{cart.ready ? cart.count : 0}</b>
          </button>
        </div>
      </header>
      <main id="main" className={s.main}>{children}</main>
      <footer className={s.footer}>
        <div className={s.footerInner}>
          <span>© {new Date().getFullYear()} TYN × PROATHLETIC · Almaty, Kazakhstan</span>
          <nav>
            <Link href="/shipping/">Shipping</Link>
            <Link href="/returns/">Returns</Link>
            <Link href="/faq/">FAQ</Link>
            <Link href="/tyn/contact/">Contact</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
          </nav>
        </div>
      </footer>
      <CartDrawer styles={s} freeShippingThreshold={30000} />
    </div>
  );
}
