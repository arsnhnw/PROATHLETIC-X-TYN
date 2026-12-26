"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteProduct, listCategories, listProducts, setProductFlags } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { effectivePrice, isOnSale, totalStock } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Product } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Loading, money, PageHeader, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function ProductsList() {
  const { brand } = useBrandFilter();
  const { t } = useI18n();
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
      if (term && !`${p.name} ${Object.values(p.translations ?? {}).map((x) => x?.name ?? "").join(" ")} ${p.slug} ${p.variants.map((v) => v.sku).join(" ")}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [products.data, brand, cat, status, q]);

  async function flag(p: Product, key: "is_published" | "in_collection" | "is_bestseller") {
    const next = !p[key];
    products.setData((list) => (list ?? []).map((x) => (x.id === p.id ? { ...x, [key]: next } : x)));
    try {
      await setProductFlags(p.id, { [key]: next });
      toast("ok", `${p.name}: ${t(`a.flag.${key}`)} — ${next ? t("a.on") : t("a.off")}`);
    } catch (e) {
      toast("err", e instanceof Error ? (/in_collection/.test(e.message) ? t("a.site.needMigration") : e.message) : t("a.updateFailed"));
      products.reload();
    }
  }
  async function remove(p: Product) {
    if (!(await confirm({ title: t("a.prod.delTitle", { name: p.name }), body: t("a.prod.delBody"), confirm: t("a.prod.delBtn"), danger: true }))) return;
    try {
      await deleteProduct(p.id);
      toast("ok", t("a.prod.deleted"));
      products.setData((list) => (list ?? []).filter((x) => x.id !== p.id));
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.deleteFailed"));
    }
  }

  return (
    <>
      <PageHeader title={t("a.nav.products")} sub={t("shop.count", { n: rows.length, total: products.data?.length ?? 0 })}>
        <Link href="/admin/products/edit/" className={s.btn}>+ {t("a.prod.new")}</Link>
      </PageHeader>
      <div className={s.filters}>
        <input className={s.input} type="search" placeholder={t("a.prod.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("search.title")} />
        <select className={s.select} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label={t("a.status")}>
          <option value="all">{t("a.allStatuses")}</option>
          <option value="published">{t("a.prod.published")}</option>
          <option value="draft">{t("a.prod.drafts")}</option>
          <option value="low">{t("a.dash.lowTitle")}</option>
          <option value="sale">{t("filter.onSale")}</option>
        </select>
        <select className={s.select} value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("filter.category")}>
          <option value="all">{t("a.allCategories")}</option>
          {(cats.data ?? []).filter((c) => brand === "all" || c.brand === brand).map((c) => <option key={c.id} value={c.slug}>{c.brand === "tyn" ? "TYN" : "PA"} · {c.name}</option>)}
        </select>
      </div>
      {products.error ? <ErrorBox error={products.error} retry={products.reload} /> : products.loading ? <Loading /> : rows.length === 0 ? (
        <Empty title={t("a.prod.none")}><Link href="/admin/products/edit/" className={s.btn}>{t("a.prod.create")}</Link></Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th /><th>{t("a.col.product")}</th><th>{t("a.col.brand")}</th><th>{t("filter.price")}</th><th>{t("a.col.stock")}</th><th>{t("a.flag.is_published")}</th><th>{t("a.flag.in_collection")}</th><th>{t("a.flag.is_bestseller")}</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const stock = totalStock(p);
                return (
                  <tr key={p.id}>
                    <td><Img src={p.images[0]?.url} alt="" className={s.thumb} /></td>
                    <td>
                      <Link href={`/admin/products/edit/?id=${p.id}`} className={s.strong}>{p.name}</Link>
                      <br /><small className={s.muted}>{t("a.prod.variantsN", { n: p.variants.length })}</small>
                    </td>
                    <td><BrandBadge brand={p.brand} /></td>
                    <td className={s.num}>{money(effectivePrice(p))}{isOnSale(p) && <><br /><s className={s.muted}>{money(p.price)}</s></>}</td>
                    <td className={s.num}><b className={stock === 0 ? s.errText : stock <= 5 ? s.warnText : ""}>{stock}</b></td>
                    {(["is_published", "in_collection", "is_bestseller"] as const).map((k) => (
                      <td key={k}>
                        <button type="button" className={p[k] ? s.pillOn : s.pill} onClick={() => flag(p, k)} aria-pressed={p[k]} aria-label={`${t(`a.flag.${k}`)}: ${p.name}`}>{p[k] ? t("a.yes") : t("a.no")}</button>
                      </td>
                    ))}
                    <td className={s.actionsCell}>
                      <Link href={`/admin/products/edit/?id=${p.id}`} className={s.btnLink}>{t("a.edit")}</Link>
                      <Link prefetch={false} href={`/${p.brand}/products/${p.slug}/`} target="_blank" className={s.btnLink}>{t("a.view")}</Link>
                      <button type="button" className={s.btnLinkDanger} onClick={() => remove(p)}>{t("a.delete")}</button>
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
