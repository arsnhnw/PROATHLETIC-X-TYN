"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { getProductById, listCategories, listCollections, removeImage, saveProduct, uploadImage, validateImage, type ProductPayload } from "@/lib/admin/api";
import { BASE_PATH } from "@/lib/config";
import { slugify, sortSizes } from "@/lib/format";
import { loc, useI18n } from "@/lib/i18n";
import type { Brand } from "@/lib/types";
import { ErrorBox, Field, Loading, PageHeader, Toggle, TranslationFields, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

type ImgRow = ProductPayload["images"][number] & { key: string };
type Var = ProductPayload["variants"][number] & { key: string };
const k = () => Math.random().toString(36).slice(2);

const EMPTY = (brand: Brand): ProductPayload => ({
  brand, slug: "", name: "", category_id: null, short_description: "", description: "", details: [], specs: {}, price: 0, sale_price: null,
  is_featured: false, is_bestseller: false, is_new: false, is_limited: false, in_collection: false, is_published: false, position: 0, seo_title: "", seo_description: "",
  collection_ids: [], images: [], variants: [], translations: {},
});

export function ProductEditor() {
  const toast = useToast();
  const { t, lang } = useI18n();
  const confirm = useConfirm();
  const { brand: brandFilter } = useBrandFilter();
  const [id, setId] = useState<string | null | undefined>(undefined);
  const [p, setP] = useState<ProductPayload | null>(null);
  const [images, setImages] = useState<ImgRow[]>([]);
  const [variants, setVariants] = useState<Var[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [cats, setCats] = useState<Awaited<ReturnType<typeof listCategories>>>([]);
  const [cols, setCols] = useState<Awaited<ReturnType<typeof listCollections>>>([]);
  // generator
  const [genColors, setGenColors] = useState("Black:#141414, White:#f3f3f1");
  const [genSizes, setGenSizes] = useState("XS, S, M, L, XL, XXL");
  const [genStock, setGenStock] = useState(10);

  useEffect(() => {
    const qid = new URLSearchParams(window.location.search).get("id");
    setId(qid);
    Promise.all([listCategories(), listCollections()]).then(([a, b]) => { setCats(a); setCols(b); }).catch((e) => setLoadErr(e.message));
    if (!qid) {
      setP(EMPTY(brandFilter === "all" ? "tyn" : brandFilter));
      return;
    }
    getProductById(qid)
      .then((x) => {
        if (!x) return setLoadErr(t("pdp.notFound"));
        setSlugTouched(true);
        setP({
          id: x.id, brand: x.brand, slug: x.slug, name: x.name, category_id: x.category_id, short_description: x.short_description ?? "", description: x.description ?? "",
          details: x.details, specs: x.specs, price: x.price, sale_price: x.sale_price, is_featured: x.is_featured, is_bestseller: x.is_bestseller, is_new: x.is_new,
          is_limited: x.is_limited, in_collection: x.in_collection, is_published: x.is_published, position: x.position, seo_title: x.seo_title ?? "", seo_description: x.seo_description ?? "",
          collection_ids: x.collection_ids, images: [], variants: [], translations: x.translations ?? {},
        });
        setImages(x.images.map((i) => ({ id: i.id, url: i.url, storage_path: i.storage_path ?? null, alt: i.alt ?? "", color: i.color, position: i.position, key: k() })));
        setVariants(x.variants.map((v) => ({ id: v.id, sku: v.sku, color: v.color, color_hex: v.color_hex, size: v.size, price_override: v.price_override, position: v.position, is_active: v.is_active, stock: v.stock, key: k() })));
      })
      .catch((e: unknown) => setLoadErr(e instanceof Error ? e.message : t("common.error")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);

  const colorNames = useMemo(() => [...new Set(variants.map((v) => v.color))], [variants]);
  if (loadErr) return <ErrorBox error={loadErr} />;
  if (!p || id === undefined) return <Loading />;

  const set = <K extends keyof ProductPayload>(key: K, val: ProductPayload[K]) => {
    setDirty(true);
    setP((cur) => (cur ? { ...cur, [key]: val } : cur));
  };
  const brandCats = cats.filter((c) => c.brand === p.brand);
  const brandCols = cols.filter((c) => c.brand === p.brand);

  async function addFiles(files: FileList | null) {
    if (!files?.length || !p) return;
    const list = [...files];
    for (const f of list) {
      const problem = validateImage(f);
      if (problem) {
        toast("err", problem);
        continue;
      }
      const key = k();
      const preview = URL.createObjectURL(f);
      setImages((cur) => [...cur, { key, url: preview, alt: p.name, color: null, position: cur.length, storage_path: null }]);
      setUploading((n) => n + 1);
      try {
        const r = await uploadImage(f, `products/${p.brand}`);
        setImages((cur) => cur.map((i) => (i.key === key ? { ...i, url: r.url, storage_path: r.path } : i)));
        setDirty(true);
      } catch (e) {
        toast("err", e instanceof Error ? e.message : t("a.img.failed"));
        setImages((cur) => cur.filter((i) => i.key !== key));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }
  function moveImage(i: number, d: number) {
    setDirty(true);
    setImages((cur) => {
      const next = [...cur];
      const j = i + d;
      if (j < 0 || j >= next.length) return cur;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function updateVariant(key: string, patch: Partial<Var>) {
    setDirty(true);
    setVariants((cur) => cur.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  }
  function generate() {
    if (!p) return;
    const colors = genColors.split(",").map((c) => c.trim()).filter(Boolean).map((c) => {
      const [name, hex] = c.split(":").map((x) => x.trim());
      return { name, hex: hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : null };
    });
    const sizes = sortSizes(genSizes.split(",").map((x) => x.trim().toUpperCase()).filter(Boolean));
    if (!colors.length || !sizes.length) return toast("err", t("a.ed.genNeed"));
    const base = (p.slug || slugify(p.name) || "item").toUpperCase().replace(/-/g, "").slice(0, 8);
    const prefix = p.brand === "tyn" ? "TYN" : "PA";
    const added: Var[] = [];
    for (const c of colors)
      for (const sz of sizes) {
        if (variants.some((v) => v.color === c.name && v.size === sz)) continue;
        added.push({ key: k(), sku: `${prefix}-${base}-${slugify(c.name).toUpperCase().slice(0, 4)}-${sz.replace(/\s/g, "")}`, color: c.name, color_hex: c.hex, size: sz, price_override: null, position: variants.length + added.length, is_active: true, stock: genStock });
      }
    setVariants((cur) => [...cur, ...added]);
    setDirty(true);
    toast("info", t("a.ed.genAdded", { n: added.length }));
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!p) return e;
    if (p.name.trim().length < 2) e.name = t("a.ed.v.name");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) e.slug = t("a.v.slug");
    if (!(p.price > 0)) e.price = t("a.ed.v.price");
    if (p.sale_price != null && (p.sale_price <= 0 || p.sale_price >= p.price)) e.sale_price = t("a.ed.v.sale");
    if (variants.length === 0) e.variants = t("a.ed.v.variants");
    const skus = variants.map((v) => v.sku.trim());
    if (skus.some((x) => x.length < 2)) e.variants = t("a.ed.v.sku");
    if (new Set(skus).size !== skus.length) e.variants = t("a.ed.v.skuUnique");
    const combos = variants.map((v) => `${v.color}|${v.size}`);
    if (new Set(combos).size !== combos.length) e.variants = t("a.ed.v.combo");
    if (variants.some((v) => !Number.isInteger(v.stock) || v.stock < 0)) e.variants = t("a.v.stock");
    if (p.is_published && images.length === 0) e.images = t("a.ed.v.images");
    return e;
  }

  async function save() {
    if (!p) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return toast("err", t("a.v.fix"));
    if (uploading) return toast("info", t("a.ed.waitUploads"));
    setSaving(true);
    try {
      const newId = await saveProduct({
        ...p,
        name: p.name.trim(),
        images: images.map((i, idx) => ({ id: i.id, url: i.url, storage_path: i.storage_path ?? null, alt: i.alt || p.name, color: i.color || null, position: idx })),
        variants: variants.map((v, idx) => ({ id: v.id, sku: v.sku.trim(), color: v.color.trim() || "Default", color_hex: v.color_hex, size: v.size.trim() || "ONE SIZE", price_override: v.price_override, position: idx, is_active: v.is_active, stock: v.stock })),
      });
      setDirty(false);
      toast("ok", p.id ? t("a.ed.saved") : t("a.ed.created"));
      setTimeout(() => window.location.assign(`${BASE_PATH}/admin/products/edit/?id=${newId}`), 350);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("a.saveFailed");
      toast("err", msg.includes("products_brand_slug_key") ? t("a.v.slugTaken") : msg.includes("product_variants_sku_key") ? t("a.ed.v.skuTaken") : msg);
    } finally {
      setSaving(false);
    }
  }

  async function removeImg(img: ImgRow) {
    if (!(await confirm({ title: t("a.ed.imgDelTitle"), body: t("a.ed.imgDelBody"), confirm: t("common.remove"), danger: true }))) return;
    setImages((cur) => cur.filter((i) => i.key !== img.key));
    setDirty(true);
    if (!img.id && img.storage_path) removeImage(img.storage_path).catch(() => undefined);
  }

  const specsText = Object.entries(p.specs).map(([a, b]) => `${a}: ${b}`).join("\n");

  return (
    <>
      <PageHeader title={p.id ? `${t("a.edit")} · ${p.name || ""}` : t("a.prod.new")} sub={p.id ? `/${p.brand}/products/${p.slug}` : t("a.ed.newSub")}>
        <Link href="/admin/products/" className={s.btnGhost}>{t("a.back")}</Link>
        {p.id && <Link prefetch={false} href={`/${p.brand}/products/${p.slug}/`} target="_blank" className={s.btnGhost}>{t("a.viewOnStore")} ↗</Link>}
        <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? t("a.saving") : t("a.ed.save")}</button>
      </PageHeader>

      <div className={s.editor}>
        <div className={s.editorMain}>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ed.basics")}</h2>
            <div className={s.formGrid}>
              <Field label={t("a.col.brand")}>
                <select className={s.select} value={p.brand} onChange={(e) => { set("brand", e.target.value as Brand); set("category_id", null); set("collection_ids", []); }}>
                  <option value="tyn">TYN</option>
                  <option value="proathletic">PROATHLETIC</option>
                </select>
              </Field>
              <Field label={t("filter.category")}>
                <select className={s.select} value={p.category_id ?? ""} onChange={(e) => set("category_id", e.target.value || null)}>
                  <option value="">— {t("a.none")} —</option>
                  {brandCats.map((c) => <option key={c.id} value={c.id}>{loc(c, "name", lang)}</option>)}
                </select>
              </Field>
              <Field label={t("a.ed.name")} hint={t("a.ed.baseHint")} error={errors.name} wide>
                <input className={s.input} value={p.name} onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
              </Field>
              <Field label={t("a.slug")} error={errors.slug} hint={`/${p.brand}/products/${p.slug || "…"}`} wide>
                <input className={s.input} value={p.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
              </Field>
              <Field label={t("a.ed.short")} wide><input className={s.input} value={p.short_description} maxLength={200} onChange={(e) => set("short_description", e.target.value)} /></Field>
              <Field label={t("a.ed.desc")} wide><textarea className={s.textarea} rows={5} value={p.description} onChange={(e) => set("description", e.target.value)} /></Field>
              <Field label={t("a.ed.details")} wide><textarea className={s.textarea} rows={4} value={p.details.join("\n")} onChange={(e) => set("details", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} /></Field>
              <Field label={t("a.ed.specs")} hint={t("a.ed.specsHint")} wide>
                <textarea className={s.textarea} rows={4} defaultValue={specsText} onBlur={(e) => set("specs", Object.fromEntries(e.target.value.split("\n").map((l) => l.split(":")).filter((x) => x.length >= 2 && x[0].trim()).map(([a, ...b]) => [a.trim(), b.join(":").trim()])))} />
              </Field>
            </div>
            <TranslationFields
              value={p.translations}
              onChange={(v) => set("translations", v)}
              fields={[
                { key: "name", label: t("a.ed.name") },
                { key: "short_description", label: t("a.ed.short") },
                { key: "description", label: t("a.ed.desc"), multiline: true },
                { key: "details", label: t("a.ed.details"), list: true },
              ]}
            />
          </section>

          <section className={s.card}>
            <div className={s.cardHead}>
              <h2 className={s.h3}>{t("a.ed.images")}</h2>
              <label className={s.btnGhost}>
                {uploading ? `${t("a.img.uploading")} (${uploading})` : `+ ${t("a.ed.uploadImages")}`}
                <input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
            {errors.images && <p className={s.fieldError}>{errors.images}</p>}
            {images.length === 0 ? <p className={s.muted}>{t("a.ed.noImages")}</p> : (
              <ul className={s.imageList}>
                {images.map((im, i) => (
                  <li key={im.key}>
                    <div className={s.imageThumb}><Img src={im.url} alt="" />{i === 0 && <span>{t("a.ed.main")}</span>}{i === 1 && <span>{t("a.ed.hover")}</span>}</div>
                    <input className={s.input} placeholder={t("a.ed.alt")} value={im.alt} onChange={(e) => { setDirty(true); setImages((cur) => cur.map((x) => (x.key === im.key ? { ...x, alt: e.target.value } : x))); }} />
                    <select className={s.select} value={im.color ?? ""} onChange={(e) => { setDirty(true); setImages((cur) => cur.map((x) => (x.key === im.key ? { ...x, color: e.target.value || null } : x))); }} aria-label={t("filter.colour")}>
                      <option value="">{t("a.ed.allColours")}</option>
                      {colorNames.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <div className={s.row}>
                      <button type="button" className={s.iconBtn} onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label={t("common.prev")}>←</button>
                      <button type="button" className={s.iconBtn} onClick={() => moveImage(i, 1)} disabled={i === images.length - 1} aria-label={t("common.next")}>→</button>
                      <button type="button" className={s.btnLinkDanger} onClick={() => removeImg(im)}>{t("common.remove")}</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ed.variants")}</h2>
            <p className={s.muted}>{t("a.ed.variantsHint")}</p>
            <div className={s.generator}>
              <Field label={t("a.ed.genColours")}><input className={s.input} value={genColors} onChange={(e) => setGenColors(e.target.value)} /></Field>
              <Field label={t("a.ed.genSizes")}><input className={s.input} value={genSizes} onChange={(e) => setGenSizes(e.target.value)} /></Field>
              <Field label={t("a.ed.genStock")}><input className={s.input} type="number" min={0} value={genStock} onChange={(e) => setGenStock(Math.max(0, Number(e.target.value)))} /></Field>
              <button type="button" className={s.btnGhost} onClick={generate}>{t("a.ed.generate")}</button>
            </div>
            {errors.variants && <p className={s.fieldError}>{errors.variants}</p>}
            {variants.length > 0 && (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead><tr><th>{t("filter.colour")}</th><th>Hex</th><th>{t("filter.size")}</th><th>{t("a.col.stock")}</th><th>SKU</th><th>{t("a.ed.priceOverride")}</th><th>{t("a.ed.active")}</th><th /></tr></thead>
                  <tbody>
                    {variants.map((v) => (
                      <tr key={v.key} className={!v.is_active ? s.rowMuted : ""}>
                        <td><input className={s.inputSm} value={v.color} onChange={(e) => updateVariant(v.key, { color: e.target.value })} aria-label={t("filter.colour")} /></td>
                        <td><input type="color" value={v.color_hex ?? "#888888"} onChange={(e) => updateVariant(v.key, { color_hex: e.target.value })} aria-label="Hex" /></td>
                        <td><input className={s.inputXs} value={v.size} onChange={(e) => updateVariant(v.key, { size: e.target.value.toUpperCase() })} aria-label={t("filter.size")} /></td>
                        <td><input className={s.inputXs} type="number" min={0} value={v.stock} onChange={(e) => updateVariant(v.key, { stock: Math.max(0, Math.floor(Number(e.target.value))) })} aria-label={t("a.col.stock")} /></td>
                        <td><input className={s.inputSm} value={v.sku} onChange={(e) => updateVariant(v.key, { sku: e.target.value.toUpperCase() })} aria-label="SKU" /></td>
                        <td><input className={s.inputXs} type="number" min={0} placeholder="—" value={v.price_override ?? ""} onChange={(e) => updateVariant(v.key, { price_override: e.target.value === "" ? null : Number(e.target.value) })} aria-label={t("a.ed.priceOverride")} /></td>
                        <td><input type="checkbox" checked={v.is_active} onChange={(e) => updateVariant(v.key, { is_active: e.target.checked })} aria-label={t("a.ed.active")} /></td>
                        <td><button type="button" className={s.btnLinkDanger} onClick={() => { setDirty(true); setVariants((cur) => cur.filter((x) => x.key !== v.key)); }}>{t("common.remove")}</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className={s.editorSide}>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ed.visibility")}</h2>
            <Toggle checked={p.is_published} onChange={(v) => set("is_published", v)} label={t("a.ed.publishedLong")} />
            <Toggle checked={p.in_collection} onChange={(v) => set("in_collection", v)} label={t("a.ed.inCollection")} />
            <Toggle checked={p.is_bestseller} onChange={(v) => set("is_bestseller", v)} label={t("a.ed.inBestsellers")} />
            <Toggle checked={p.is_featured} onChange={(v) => set("is_featured", v)} label={t("a.ed.featuredLong")} />
            <Toggle checked={p.is_limited} onChange={(v) => set("is_limited", v)} label={t("pa.limitedRelease")} />
            <Field label={t("a.position")} hint={t("a.positionHint")}><input className={s.input} type="number" value={p.position} onChange={(e) => set("position", Number(e.target.value))} /></Field>
          </section>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ed.pricing")}</h2>
            <Field label={t("a.ed.price")} error={errors.price}><input className={s.input} type="number" min={0} step={100} value={p.price || ""} onChange={(e) => set("price", Number(e.target.value))} /></Field>
            <Field label={t("a.ed.salePrice")} error={errors.sale_price} hint={t("a.ed.saleHint")}><input className={s.input} type="number" min={0} step={100} value={p.sale_price ?? ""} onChange={(e) => set("sale_price", e.target.value === "" ? null : Number(e.target.value))} /></Field>
          </section>
          <section className={s.card}>
            <h2 className={s.h3}>{t("nav.collections")}</h2>
            {brandCols.length === 0 ? <p className={s.muted}>{t("a.ed.noCols")}</p> : brandCols.map((c) => (
              <label key={c.id} className={s.check}>
                <input type="checkbox" checked={p.collection_ids.includes(c.id)} onChange={(e) => set("collection_ids", e.target.checked ? [...p.collection_ids, c.id] : p.collection_ids.filter((x) => x !== c.id))} />
                {c.name} <small className={s.muted}>{loc(c, "subtitle", lang)}</small>
              </label>
            ))}
          </section>
          <section className={s.card}>
            <h2 className={s.h3}>SEO</h2>
            <Field label={t("a.ed.seoTitle")}><input className={s.input} value={p.seo_title} onChange={(e) => set("seo_title", e.target.value)} /></Field>
            <Field label={t("a.ed.seoDesc")}><textarea className={s.textarea} rows={3} value={p.seo_description} onChange={(e) => set("seo_description", e.target.value)} /></Field>
          </section>
        </aside>
      </div>
    </>
  );
}
