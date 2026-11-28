"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/components/shared/types";
import { currentAdmin, signOut } from "@/lib/admin/api";
import { isSupabaseConfigured } from "@/lib/config";
import { getSupabase } from "@/lib/supabase/client";
import { AdminProviders, BrandFilterProvider, Loading, useBrandFilter } from "./ui";
import s from "@/styles/admin/admin.module.css";

const NAV = [
  { href: "/admin/", label: "Dashboard", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z" },
  { href: "/admin/orders/", label: "Orders", icon: "M6 2l-3 4v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0" },
  { href: "/admin/products/", label: "Products", icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { href: "/admin/inventory/", label: "Inventory", icon: "M4 4h16v4H4zm0 6h16v10H4zm5 4h6" },
  { href: "/admin/collections/", label: "Collections", icon: "M4 6h16M4 12h16M4 18h10" },
  { href: "/admin/categories/", label: "Categories", icon: "M3 7h7v7H3zm11 0h7v7h-7zM3 17h18" },
  { href: "/admin/banners/", label: "Homepage", icon: "M3 4h18v12H3zm4 16h10M9 16v4m6-4v4" },
  { href: "/admin/customers/", label: "Customers", icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8m13 10v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" },
  { href: "/admin/settings/", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14.5 2h-5l-.4 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 000 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2l.4 2.6h5l.4-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: "checking" | "ok" | "denied" | "anon" | "error"; email?: string; error?: string }>({ status: "checking" });
  const router = useRouter();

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
  if (state.status === "checking" || state.status === "anon") return <div className={s.center}><Loading label="Checking access…" /></div>;
  if (state.status === "error") return <div className={s.center}><p className={s.errorBox}>Could not verify your session: {state.error}</p></div>;
  if (state.status === "denied")
    return (
      <div className={s.center}>
        <div className={s.card} style={{ maxWidth: 440 }}>
          <h1 className={s.h2}>No access</h1>
          <p>{state.email} is signed in but is not an administrator of this store. Ask the store owner to grant access.</p>
          <button type="button" className={s.btn} onClick={() => signOut().then(() => router.replace("/admin/login/"))}>Sign out</button>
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
  useEffect(() => setOpen(false), [pathname]);
  const active = (href: string) => (href === "/admin/" ? pathname === "/admin" || pathname === "/admin/" : pathname.startsWith(href.replace(/\/$/, "")));
  return (
    <div className={s.frame}>
      <aside className={cx(s.sidebar, open && s.sidebarOpen)}>
        <Link href="/admin/" className={s.brandMark}>TYN <span>×</span> PA <small>Admin</small></Link>
        <nav aria-label="Admin">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cx(s.navItem, active(n.href) && s.navOn)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={n.icon} /></svg>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className={s.sideFoot}>
          <Link href="/tyn/" target="_blank">View TYN ↗</Link>
          <Link href="/proathletic/" target="_blank">View PROATHLETIC ↗</Link>
          <span className={s.who}>{email}</span>
          <button type="button" className={s.btnLink} onClick={() => signOut().then(() => router.replace("/admin/login/"))}>Sign out</button>
        </div>
      </aside>
      {open && <div className={s.sideOverlay} onClick={() => setOpen(false)} />}
      <div className={s.content}>
        <div className={s.topbar}>
          <button type="button" className={s.menuBtn} onClick={() => setOpen(true)} aria-label="Open navigation">☰</button>
          <div className={s.brandSwitch} role="group" aria-label="Brand filter">
            {(["all", "tyn", "proathletic"] as const).map((b) => (
              <button key={b} type="button" aria-pressed={brand === b} className={cx(brand === b && s.brandOn)} onClick={() => setBrand(b)}>
                {b === "all" ? "All brands" : b === "tyn" ? "TYN" : "PROATHLETIC"}
              </button>
            ))}
          </div>
        </div>
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}

function SetupRequired() {
  return (
    <div className={s.center}>
      <div className={s.card} style={{ maxWidth: 640 }}>
        <h1 className={s.h2}>Connect Supabase to use the admin</h1>
        <p>The admin panel manages products, orders and content stored in Supabase. This build has no Supabase connection, so the storefront is running on seed data.</p>
        <ol className={s.steps}>
          <li>Run the SQL in <code>supabase/migrations</code> (in order) and then <code>supabase/seed.sql</code> in your Supabase project.</li>
          <li>Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (GitHub → Settings → Secrets and variables → Actions for the Pages deploy, or <code>.env.local</code> locally).</li>
          <li>Create your user in Supabase Auth, then grant it the owner role:<br /><code>insert into user_roles (user_id, role) select id, &apos;owner&apos; from auth.users where email = &apos;you@example.com&apos;;</code></li>
          <li>Disable public sign-ups in Supabase Auth settings.</li>
        </ol>
        <Link href="/" className={s.btn}>Back to store</Link>
      </div>
    </div>
  );
}
