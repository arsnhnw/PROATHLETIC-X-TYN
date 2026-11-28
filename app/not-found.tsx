"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/config";

/**
 * 404. Products/collections created in /admin after the last static build have
 * no pre-rendered page yet — forward them to the client-rendered fallback route.
 */
export default function NotFound() {
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const path = window.location.pathname.slice(BASE_PATH.length);
    const m = path.match(/^\/(tyn|proathletic)\/products\/([^/]+)\/?$/);
    if (m) {
      window.location.replace(`${BASE_PATH}/${m[1]}/product/?slug=${encodeURIComponent(decodeURIComponent(m[2]))}`);
      return;
    }
    setChecking(false);
  }, []);
  return (
    <main style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24, fontFamily: "system-ui, sans-serif", background: "#f4f2ee", color: "#151515" }}>
      {checking ? (
        <p aria-busy="true">Loading…</p>
      ) : (
        <div>
          <p style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.6 }}>Error 404</p>
          <h1 style={{ fontSize: "clamp(32px,6vw,64px)", margin: "12px 0 16px", fontWeight: 900 }}>Page not found</h1>
          <p style={{ marginBottom: 28, opacity: 0.75 }}>The page you are looking for has moved or no longer exists.</p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/tyn/" style={{ padding: "14px 24px", background: "#1b2524", color: "#f3ede1", fontWeight: 700, fontSize: 13, letterSpacing: "0.12em" }}>SHOP TYN</Link>
            <Link href="/proathletic/" style={{ padding: "14px 24px", background: "#0d0d0d", color: "#c6ff00", fontWeight: 700, fontSize: 13, letterSpacing: "0.12em" }}>SHOP PROATHLETIC</Link>
          </div>
        </div>
      )}
    </main>
  );
}
