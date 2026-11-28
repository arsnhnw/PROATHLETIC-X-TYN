"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { listProducts, setStock } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { BrandBadge, Empty, ErrorBox, Loading, PageHeader, useBrandFilter, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function InventoryAdmin() {
  const { brand } = useBrandFilter();
  const toast = useToast();
  const products = useAsync(listProducts, []);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const f = new URLSearchParams(window.location.search).get("filter");
    if (f === "low" || f === "out") setFilter(f);
  }, []);

  const rows = useMemo(() => {
    const term = q.toLowerCase();
    return (products.data ?? [])
      .filter((p) => brand === "all" || p.brand === brand)
      .flatMap((p) => p.variants.map((v) => ({ p, v })))
      .filter(({ p, v }) => (filter === "low" ? v.stock > 0 && v.stock <= 3 : filter === "out" ? v.stock === 0 : true) && (!term || `${p.name} ${v.sku} ${v.color}`.toLowerCase().includes(term)));
  }, [products.data, brand, q, filter]);

  async function saveAll() {
    const entries = Object.entries(edits);
    if (!entries.length) return;
    setSaving(true);
    try {
      for (const [id, qty] of entries) await setStock(id, qty);
      toast("ok", `${entries.length} stock level(s) updated — storefront availability updated.`);
      setEdits({});
      products.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Inventory" sub="Stock per variant (colour × size).">
        <button type="button" className={s.btn} disabled={!Object.keys(edits).length || saving} onClick={saveAll}>{saving ? "Saving…" : `Save changes${Object.keys(edits).length ? ` (${Object.keys(edits).length})` : ""}`}</button>
      </PageHeader>
      <div className={s.filters}>
        <input className={s.input} type="search" placeholder="Search product, SKU or colour" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inventory" />
        <div className={s.segmented}>
          {(["all", "low", "out"] as const).map((f) => <button key={f} type="button" aria-pressed={filter === f} className={filter === f ? s.segOn : ""} onClick={() => setFilter(f)}>{f === "all" ? "All" : f === "low" ? "Low (1–3)" : "Sold out"}</button>)}
        </div>
      </div>
      {products.error ? <ErrorBox error={products.error} retry={products.reload} /> : products.loading ? <Loading /> : rows.length === 0 ? <Empty title="No variants match." /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Brand</th><th>Product</th><th>Colour</th><th>Size</th><th>SKU</th><th>Stock</th><th>Quick</th></tr></thead>
            <tbody>
              {rows.slice(0, 600).map(({ p, v }) => {
                const val = edits[v.id] ?? v.stock;
                const set = (n: number) => setEdits((e) => ({ ...e, [v.id]: Math.max(0, Math.floor(n)) }));
                return (
                  <tr key={v.id} className={edits[v.id] !== undefined ? s.rowEdited : ""}>
                    <td><BrandBadge brand={p.brand} /></td>
                    <td><Link href={`/admin/products/edit/?id=${p.id}`}>{p.name}</Link>{!p.is_published && <small className={s.muted}> (draft)</small>}</td>
                    <td><span className={s.swatch} style={{ background: v.color_hex ?? "#999" }} /> {v.color}</td>
                    <td>{v.size}</td>
                    <td><code className={s.code}>{v.sku}</code></td>
                    <td><input className={s.inputXs} type="number" min={0} value={val} onChange={(e) => set(Number(e.target.value))} aria-label={`Stock for ${v.sku}`} /> {val === 0 ? <b className={s.errText}>out</b> : val <= 3 ? <b className={s.warnText}>low</b> : null}</td>
                    <td className={s.row}><button type="button" className={s.iconBtn} onClick={() => set(val - 1)} aria-label="Minus one">−</button><button type="button" className={s.iconBtn} onClick={() => set(val + 1)} aria-label="Plus one">+</button><button type="button" className={s.iconBtn} onClick={() => set(val + 10)} aria-label="Plus ten">+10</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length > 600 && <p className={s.muted}>Showing first 600 of {rows.length}. Use search to narrow down.</p>}
        </div>
      )}
    </>
  );
}
