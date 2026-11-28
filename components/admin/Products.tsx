"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteProduct, listCategories, listProducts, setProductFlags } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { effectivePrice, isOnSale, totalStock } from "@/lib/format";
import type { Product } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Loading, money, PageHeader, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function ProductsList() {
  const { brand } = useBrandFilter();
  const toast = useToast();
  const confirm = useConfirm();
  const products = useAsync(listProducts, []);
  const cats = useAsync(listCategories, []);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft" | "low" | "sale">("all");
  const [cat, setCat] = useState("all");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (products.data ?? []).filter((p) => {
      if (brand !== "all" && p.brand !== brand) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (status === "published" && !p.is_published) return false;
      if (status === "draft" && p.is_published) return false;
      if (status === "low" && !p.variants.some((v) => v.stock <= 3)) return false;
      if (status === "sale" && !isOnSale(p)) return false;
      if (term && !`${p.name} ${p.slug} ${p.variants.map((v) => v.sku).join(" ")}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [products.data, brand, cat, status, q]);

  async function flag(p: Product, key: "is_published" | "is_featured" | "is_bestseller" | "is_new") {
    const next = !p[key];
    products.setData((list) => (list ?? []).map((x) => (x.id === p.id ? { ...x, [key]: next } : x)));
    try {
      await setProductFlags(p.id, { [key]: next });
      toast("ok", `${p.name}: ${key.replace("is_", "")} ${next ? "on" : "off"}`);
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Update failed");
      products.reload();
    }
  }
  async function remove(p: Product) {
    if (!(await confirm({ title: `Delete “${p.name}”?`, body: "The product, its variants, stock and uploaded images will be permanently deleted. Past orders keep their line items.", confirm: "Delete product", danger: true }))) return;
    try {
      await deleteProduct(p.id);
      toast("ok", "Product deleted");
      products.setData((list) => (list ?? []).filter((x) => x.id !== p.id));
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Delete failed");
    }
  }

  return (
    <>
      <PageHeader title="Products" sub={`${rows.length} of ${products.data?.length ?? 0} products`}>
        <Link href="/admin/products/edit/" className={s.btn}>+ New product</Link>
      </PageHeader>
      <div className={s.filters}>
        <input className={s.input} type="search" placeholder="Search name, slug or SKU" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <select className={s.select} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status filter">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="low">Low stock</option>
          <option value="sale">On sale</option>
        </select>
        <select className={s.select} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category filter">
          <option value="all">All categories</option>
          {(cats.data ?? []).filter((c) => brand === "all" || c.brand === brand).map((c) => <option key={c.id} value={c.slug}>{c.brand === "tyn" ? "TYN" : "PA"} · {c.name}</option>)}
        </select>
      </div>
      {products.error ? <ErrorBox error={products.error} retry={products.reload} /> : products.loading ? <Loading /> : rows.length === 0 ? (
        <Empty title="No products match."><Link href="/admin/products/edit/" className={s.btn}>Create a product</Link></Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th /><th>Product</th><th>Brand</th><th>Price</th><th>Stock</th><th>Published</th><th>Featured</th><th>Best</th><th>New</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const stock = totalStock(p);
                return (
                  <tr key={p.id}>
                    <td><Img src={p.images[0]?.url} alt="" className={s.thumb} /></td>
                    <td>
                      <Link href={`/admin/products/edit/?id=${p.id}`} className={s.strong}>{p.name}</Link>
                      <br /><small className={s.muted}>/{p.slug} · {p.variants.length} variants</small>
                    </td>
                    <td><BrandBadge brand={p.brand} /></td>
                    <td className={s.num}>{money(effectivePrice(p))}{isOnSale(p) && <><br /><s className={s.muted}>{money(p.price)}</s></>}</td>
                    <td className={s.num}><b className={stock === 0 ? s.errText : stock <= 5 ? s.warnText : ""}>{stock}</b></td>
                    {(["is_published", "is_featured", "is_bestseller", "is_new"] as const).map((k) => (
                      <td key={k}>
                        <button type="button" className={p[k] ? s.pillOn : s.pill} onClick={() => flag(p, k)} aria-pressed={p[k]} aria-label={`${k.replace("is_", "")} ${p.name}`}>{p[k] ? "Yes" : "No"}</button>
                      </td>
                    ))}
                    <td className={s.actionsCell}>
                      <Link href={`/admin/products/edit/?id=${p.id}`} className={s.btnLink}>Edit</Link>
                      <Link prefetch={false} href={`/${p.brand}/products/${p.slug}/`} target="_blank" className={s.btnLink}>View</Link>
                      <button type="button" className={s.btnLinkDanger} onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
