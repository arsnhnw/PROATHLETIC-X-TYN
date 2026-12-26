"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/config";
import { useI18n } from "@/lib/i18n";

/**
 * 404. Products/collections created in /admin after the last static build have
 * no pre-rendered page yet — forward them to the client-rendered fallback route.
 */
export default function NotFound() {
  const [checking, setChecking] = useState(true);
  const { t } = useI18n();
  useEffect(() => {
    const path = window.location.pathname.slice(BASE_PATH.length);
    const m = path.match(/^\/(tyn|proathletic)\/products\/([^/]+)\/?$/);
    if (m) {
      window.location.replace(`${BASE_PATH}/${m[1]}/product/?slug=${encodeURIComponent(decodeURIComponent(m[2]))}`);
      return;
    }
    // a category or collection made after the last build: open the shared catalogue
    const list = path.match(/^\/(tyn|proathletic)\/(categories|collections)\/([^/]+)\/?$/);
    if (list) {
      window.location.replace(`${BASE_PATH}/?view=${list[1]}&${list[2] === "categories" ? "category" : "collection"}=${list[3]}#catalog`);
      return;
    }
    setChecking(false);
  }, []);
  return (
    <main style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24, fontFamily: "system-ui, sans-serif", background: "#fff", color: "#151515" }}>
      {checking ? (
        <p aria-busy="true">{t("common.loading")}</p>
      ) : (
        <div>
          <p style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.6 }}>Error 404</p>
          <h1 style={{ fontSize: "clamp(32px,6vw,64px)", margin: "12px 0 16px", fontWeight: 900 }}>{t("404.title")}</h1>
          <p style={{ marginBottom: 28, opacity: 0.75 }}>{t("404.text")}</p>
          <Link href="/" style={{ display: "inline-block", padding: "14px 24px", background: "#4d7000", color: "#fff", fontWeight: 700 }}>{t("common.backToStore")}</Link>
        </div>
      )}
    </main>
  );
}
