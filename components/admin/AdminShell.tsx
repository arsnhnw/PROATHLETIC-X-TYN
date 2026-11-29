"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/components/shared/types";
import { currentAdmin, signOut } from "@/lib/admin/api";
import { isSupabaseConfigured } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase/client";
import { LangSwitch } from "@/components/shared/LangSwitch";
import { AdminProviders, BrandFilterProvider, Loading, useBrandFilter } from "./ui";
import s from "@/styles/admin/admin.module.css";

const NAV = [
  { href: "/admin/", label: "a.nav.dashboard", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z" },
  { href: "/admin/orders/", label: "a.nav.orders", icon: "M6 2l-3 4v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" },
  { href: "/admin/products/", label: "a.nav.products", icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { href: "/admin/inventory/", label: "a.nav.inventory", icon: "M4 4h16v4H4zm0 6h16v10H4zm5 4h6" },
  { href: "/admin/collections/", label: "a.nav.collections", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/categories/", label: "a.nav.categories", icon: "M3 7h7v7H3zm11 0h7v7h-7zM3 17h18" },
  { href: "/admin/banners/", label: "a.nav.homepage", icon: "M3 4h18v12H3zm4 16h10M9 16v4m6-4v4" },
  { href: "/admin/partners/", label: "a.nav.partners", icon: "M8 12l2.5 2.5L16 9M7 4h10l4 4v8l-4 4H7l-4-4V8z" },
  { href: "/admin/customers/", label: "a.nav.customers", icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8m13 10v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
  { href: "/admin/settings/", label: "a.nav.settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14.5 2h-5l-.4 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 000 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2l.4 2.6h5l.4-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" },
  { href: "/admin/help/", label: "a.nav.help", icon: "M12 22a10 10 0 100-20 10 10 0 000 20zm-2.5-13a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: "checking" | "ok" | "denied" | "anon" | "error"; email?: string; error?: string }>({ status: "checking" });
  const router = useRouter();
  const { t } = useI18n();

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    const run = () =>
      currentAdmin()
        .then((a) => {
          if (!alive) return;
          if (!a) setState({ status: "anon" });
          else setState({ status: a.isAdmin ? "ok" : "denied", email: a.email });
        })
        .catch((e: unknown) => alive && setState({ status: "error", error: e instanceof Error ? e.message : "Error" }));
    run();
    const sub = getSupabase()?.auth.onAuthStateChange(() => run());
    return () => {
      alive = false;
      sub?.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (state.status === "anon") router.replace("/admin/login/");
  }, [state.status, router]);

  if (!isSupabaseConfigured) return <SetupRequired />;
  if (state.status === "checking" || state.status === "anon") return <div className={s.center}><Loading label={t("a.checking")} /></div>;
  if (state.status === "error") return <div className={s.center}><p className={s.errorBox}>{t("a.sessionError")}: {state.error}</p></div>;
  if (state.status === "denied")
    return (
      <div className={s.center}>
        <div className={s.card} style={{ maxWidth: 440 }}>
          <h1 className={s.h2}>{t("a.noAccess")}</h1>
          <p>{t("a.noAccessText", { email: state.email ?? "" })}</p>
          <button type="button" className={s.btn} onClick={() => signOut().then(() => router.replace("/admin/login/"))}>{t("a.signOut")}</button>
        </div>
      </div>
    );

  return (
    <AdminProviders>
      <BrandFilterProvider>
        <Frame email={state.email ?? ""}>{children}</Frame>
      </BrandFilterProvider>
    </AdminProviders>
  );
}

function Frame({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { brand, setBrand } = useBrandFilter();
  const { t } = useI18n();
  useEffect(() => setOpen(false), [pathname]);
  const active = (href: string) => (href === "/admin/" ? pathname === "/admin" || pathname === "/admin/" : pathname.startsWith(href.replace(/\/$/, "")));
  return (
    <div className={s.frame}>
      <aside className={cx(s.sidebar, open && s.sidebarOpen)}>
        <Link href="/admin/" className={s.brandMark}>TYN <span>×</span> PA <small>{t("a.admin")}</small></Link>
        <nav aria-label={t("a.admin")}>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cx(s.navItem, active(n.href) && s.navOn)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={n.icon} /></svg>
              {t(n.label)}
            </Link>
          ))}
        </nav>
        <div className={s.sideFoot}>
          <Link href="/tyn/" target="_blank">{t("a.view")} TYN ↗</Link>
          <Link href="/proathletic/" target="_blank">{t("a.view")} PROATHLETIC ↗</Link>
          <span className={s.who}>{email}</span>
          <button type="button" className={s.btnLink} onClick={() => signOut().then(() => router.replace("/admin/login/"))}>{t("a.signOut")}</button>
        </div>
      </aside>
      {open && <div className={s.sideOverlay} onClick={() => setOpen(false)} />}
      <div className={s.content}>
        <div className={s.topbar}>
          <button type="button" className={s.menuBtn} onClick={() => setOpen(true)} aria-label={t("nav.openMenu")}>☰</button>
          <div className={s.brandSwitch} role="group" aria-label={t("a.brandFilter")}>
            {(["all", "tyn", "proathletic"] as const).map((b) => (
              <button key={b} type="button" aria-pressed={brand === b} className={cx(brand === b && s.brandOn)} onClick={() => setBrand(b)}>
                {b === "all" ? t("a.allBrands") : b === "tyn" ? "TYN" : "PROATHLETIC"}
              </button>
            ))}
          </div>
          <LangSwitch styles={s} />
        </div>
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}

function SetupRequired() {
  const { t } = useI18n();
  return (
    <div className={s.center}>
      <div className={s.card} style={{ maxWidth: 640 }}>
        <h1 className={s.h2}>{t("a.setup.title")}</h1>
        <p>{t("a.setup.text")}</p>
        <ol className={s.steps}>
          <li>{t("a.setup.s1")} <code>supabase/migrations</code> → <code>supabase/seed.sql</code></li>
          <li>{t("a.setup.s2")} <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
          <li>{t("a.setup.s3")}<br /><code>insert into user_roles (user_id, role) select id, &apos;owner&apos; from auth.users where email = &apos;you@example.com&apos;;</code></li>
          <li>{t("a.setup.s4")}</li>
        </ol>
        <p>{t("a.setup.guide")} <code>docs/ADMIN_GUIDE_RU.md</code>, <code>docs/SUPABASE_SETUP_RU.md</code></p>
        <Link href="/" className={s.btn}>{t("common.backToStore")}</Link>
      </div>
    </div>
  );
}
