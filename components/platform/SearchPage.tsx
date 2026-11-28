"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Img } from "@/components/shared/Img";
import { searchAll } from "@/lib/data/catalog";
import { effectivePrice, formatMoney, isOnSale, primaryImages } from "@/lib/format";
import type { Product } from "@/lib/types";
import s from "@/styles/shared/commerce.module.css";

export function SearchPage() {
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState<"all" | "tyn" | "proathletic">("all");
  const [results, setResults] = useState<Product[] | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    setQ(sp.get("q") ?? "");
  }, []);
  useEffect(() => {
    if (!q.trim()) return setResults([]);
    let alive = true;
    setResults(null);
    const t = setTimeout(() => searchAll(q).then((r) => alive && setResults(r)).catch(() => alive && setResults([])), 150);
    window.history.replaceState(null, "", `?q=${encodeURIComponent(q)}`);
    return () => { alive = false; clearTimeout(t); };
  }, [q]);

  const shown = (results ?? []).filter((p) => brand === "all" || p.brand === brand);
  return (
    <div>
      <h1 className={s.h1}>Search</h1>
      <div className={s.searchBar}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search both stores — tee, hoodie, shorts…" aria-label="Search products" autoFocus />
      </div>
      <div className={s.segments} role="tablist">
        {(["all", "tyn", "proathletic"] as const).map((b) => (
          <button key={b} type="button" role="tab" aria-selected={brand === b} className={brand === b ? s.segOn : ""} onClick={() => setBrand(b)}>
            {b === "all" ? "All" : b === "tyn" ? "TYN" : "PROATHLETIC"} {results && `(${(results ?? []).filter((p) => b === "all" || p.brand === b).length})`}
          </button>
        ))}
      </div>
      {!q.trim() ? (
        <p className={s.muted}>Type to search across TYN and PROATHLETIC.</p>
      ) : results === null ? (
        <p className={s.muted}>Searching…</p>
      ) : shown.length === 0 ? (
        <div className={s.emptyState}><h2>No results for “{q}”</h2><p>Try a broader word like “tee”, “shorts” or a colour.</p></div>
      ) : (
        <ul className={s.results}>
          {shown.map((p) => (
            <li key={p.id}>
              <Link prefetch={false} href={`/${p.brand}/products/${p.slug}/`}>
                <Img src={primaryImages(p).main} alt={p.name} />
                <span className={p.brand === "tyn" ? s.tagTyn : s.tagPa}>{p.brand === "tyn" ? "TYN" : "PROATHLETIC"}</span>
                <strong>{p.name}</strong>
                <span>{formatMoney(effectivePrice(p))} {isOnSale(p) && <s>{formatMoney(p.price)}</s>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
