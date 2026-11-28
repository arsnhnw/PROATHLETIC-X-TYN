"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteBanner, getSettings, listBanners, listProducts, reorder, saveBanner, saveSettings, setProductFlags } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import type { Banner, Brand, HomeSections } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, ImageInput, Loading, PageHeader, Toggle, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

const PLACEMENTS: { value: Banner["placement"]; label: string; hint: string }[] = [
  { value: "hero", label: "Hero", hint: "Top of the homepage. PROATHLETIC rotates several heroes as a slideshow; TYN shows the first." },
  { value: "campaign", label: "Campaign", hint: "Full-width campaign block (TYN graphic language / PA limited drop)." },
  { value: "promo", label: "Promo tiles", hint: "Two side-by-side promotional tiles." },
  { value: "story", label: "Brand story", hint: "Storytelling section (TYN)." },
];
const SECTION_LABELS: Record<keyof HomeSections, string> = {
  hero: "Hero", marquee: "Word marquee / category index", collections: "Collections", new_arrivals: "New arrivals", campaign: "Campaign",
  bestsellers: "Best sellers", story: "Brand story / statement", promo: "Promo tiles", newsletter: "Newsletter",
};

export function HomepageAdmin() {
  const { brand: filter } = useBrandFilter();
  const brand: Brand = filter === "all" ? "tyn" : filter;
  const [tab, setTab] = useState<Brand>(brand);
  const toast = useToast();
  const confirm = useConfirm();
  const banners = useAsync(listBanners, []);
  const settings = useAsync(getSettings, []);
  const products = useAsync(listProducts, []);
  const [editing, setEditing] = useState<Partial<Banner> | null>(null);
  const b = tab;
  const st = settings.data?.find((x) => x.brand === b);

  async function toggleSection(key: keyof HomeSections, v: boolean) {
    if (!st) return;
    const next = { ...st, sections: { ...st.sections, [key]: v } };
    settings.setData((list) => (list ?? []).map((x) => (x.brand === b ? next : x)));
    try {
      await saveSettings(next);
      toast("ok", `${SECTION_LABELS[key]} ${v ? "enabled" : "hidden"} on ${b === "tyn" ? "TYN" : "PROATHLETIC"}`);
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Failed");
      settings.reload();
    }
  }
  async function move(x: Banner, d: number) {
    const same = (banners.data ?? []).filter((y) => y.brand === x.brand && y.placement === x.placement);
    const i = same.findIndex((y) => y.id === x.id);
    const j = i + d;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j], same[i]];
    await reorder("banners", same.map((y) => y.id)).catch(() => toast("err", "Reorder failed"));
    banners.reload();
  }
  async function remove(x: Banner) {
    if (!(await confirm({ title: `Delete banner “${x.title}”?`, confirm: "Delete", danger: true }))) return;
    try {
      await deleteBanner(x.id);
      toast("ok", "Banner deleted");
      banners.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Failed");
    }
  }
  async function toggleActive(x: Banner) {
    try {
      await saveBanner({ ...x, is_active: !x.is_active });
      banners.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Failed");
    }
  }
  async function toggleFeatured(id: string, v: boolean) {
    products.setData((list) => (list ?? []).map((p) => (p.id === id ? { ...p, is_featured: v } : p)));
    try {
      await setProductFlags(id, { is_featured: v });
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Failed");
      products.reload();
    }
  }

  if (banners.error) return <ErrorBox error={banners.error} retry={banners.reload} />;
  if (banners.loading || settings.loading) return <Loading />;

  return (
    <>
      <PageHeader title="Homepage" sub="Banners, sections and featured products for each storefront.">
        <Link href={`/${b}/`} target="_blank" className={s.btnGhost}>Preview {b === "tyn" ? "TYN" : "PROATHLETIC"} ↗</Link>
        <button type="button" className={s.btn} onClick={() => setEditing({ brand: b, placement: "hero", is_active: true, position: 99 })}>+ New banner</button>
      </PageHeader>
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["tyn", "proathletic"] as const).map((x) => <button key={x} type="button" aria-pressed={tab === x} className={tab === x ? s.segOn : ""} onClick={() => setTab(x)}>{x === "tyn" ? "TYN" : "PROATHLETIC"}</button>)}
      </div>

      {PLACEMENTS.map((pl) => {
        const list = (banners.data ?? []).filter((x) => x.brand === b && x.placement === pl.value);
        return (
          <section key={pl.value} className={s.card}>
            <div className={s.cardHead}>
              <div><h2 className={s.h3}>{pl.label}</h2><p className={s.muted}>{pl.hint}</p></div>
              <button type="button" className={s.btnGhost} onClick={() => setEditing({ brand: b, placement: pl.value, is_active: true, position: list.length })}>+ Add</button>
            </div>
            {list.length === 0 ? <p className={s.muted}>No {pl.label.toLowerCase()} banners — this section is hidden.</p> : (
              <ul className={s.bannerList}>
                {list.map((x) => (
                  <li key={x.id} className={!x.is_active ? s.rowMuted : ""}>
                    <Img src={x.image_url} alt="" className={s.bannerThumb} />
                    <div><b>{x.title}</b><p className={s.muted}>{x.subtitle}</p><small className={s.muted}>{x.cta_label} → {x.cta_href}</small></div>
                    <div className={s.row}>
                      <button type="button" className={s.iconBtn} onClick={() => move(x, -1)} aria-label="Move up">↑</button>
                      <button type="button" className={s.iconBtn} onClick={() => move(x, 1)} aria-label="Move down">↓</button>
                      <button type="button" className={x.is_active ? s.pillOn : s.pill} onClick={() => toggleActive(x)}>{x.is_active ? "Active" : "Off"}</button>
                      <button type="button" className={s.btnLink} onClick={() => setEditing(x)}>Edit</button>
                      <button type="button" className={s.btnLinkDanger} onClick={() => remove(x)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <div className={s.grid2}>
        <section className={s.card}>
          <h2 className={s.h3}>Homepage sections</h2>
          {st ? (Object.keys(SECTION_LABELS) as (keyof HomeSections)[]).map((k) => (
            <Toggle key={k} checked={st.sections?.[k] !== false} onChange={(v) => toggleSection(k, v)} label={SECTION_LABELS[k]} />
          )) : <p className={s.muted}>Store settings row missing for this brand — save it once in Settings.</p>}
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>Featured products</h2>
          <p className={s.muted}>Featured products appear in the “Editor&apos;s selection” rail and in featured sorting.</p>
          {products.loading ? <Loading /> : (
            <ul className={s.pickList}>
              {(products.data ?? []).filter((p) => p.brand === b).map((p) => (
                <li key={p.id}>
                  <label className={s.check}>
                    <input type="checkbox" checked={p.is_featured} onChange={(e) => toggleFeatured(p.id, e.target.checked)} />
                    <Img src={p.images[0]?.url} alt="" className={s.thumbSm} /> {p.name}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editing && <BannerDrawer value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); banners.reload(); }} />}
    </>
  );
}

function BannerDrawer({ value, onClose, onSaved }: { value: Partial<Banner>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [x, setX] = useState<Partial<Banner> & { image_path?: string | null; starts_at?: string | null; ends_at?: string | null }>(value);
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!x.title?.trim()) return toast("err", "Title is required.");
    for (const h of [x.cta_href, x.secondary_href]) if (h && !/^(\/|https:\/\/)/.test(h)) return toast("err", "Links must start with / or https://");
    if (!x.image_url) return toast("err", "Upload an image for the banner.");
    setSaving(true);
    try {
      await saveBanner({ ...(x as Banner), brand: x.brand as Brand, placement: x.placement as Banner["placement"], title: x.title.trim(), starts_at: x.starts_at || null, ends_at: x.ends_at || null } as Banner & { brand: Brand });
      toast("ok", "Banner saved — live on the storefront.");
      onSaved();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label="Edit banner">
      <div className={s.dialogOverlay} onClick={onClose} />
      <div className={s.drawer}>
        <div className={s.drawerHead}><h2 className={s.h3}>{x.id ? "Edit banner" : "New banner"} <BrandBadge brand={x.brand ?? null} /></h2><button type="button" onClick={onClose} aria-label="Close">✕</button></div>
        <div className={s.drawerBody}>
          <div className={s.formGrid}>
            <Field label="Placement">
              <select className={s.select} value={x.placement} onChange={(e) => setX({ ...x, placement: e.target.value as Banner["placement"] })}>
                {PLACEMENTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </Field>
            <Field label="Brand">
              <select className={s.select} value={x.brand} onChange={(e) => setX({ ...x, brand: e.target.value as Brand })}><option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option></select>
            </Field>
            <Field label="Title" wide><input className={s.input} value={x.title ?? ""} onChange={(e) => setX({ ...x, title: e.target.value })} /></Field>
            <Field label="Text" wide><textarea className={s.textarea} rows={3} value={x.subtitle ?? ""} onChange={(e) => setX({ ...x, subtitle: e.target.value })} /></Field>
            <Field label="Button label"><input className={s.input} value={x.cta_label ?? ""} onChange={(e) => setX({ ...x, cta_label: e.target.value })} /></Field>
            <Field label="Button link"><input className={s.input} value={x.cta_href ?? ""} placeholder="/tyn/collections/belgi/" onChange={(e) => setX({ ...x, cta_href: e.target.value })} /></Field>
            <Field label="Second button label"><input className={s.input} value={x.secondary_label ?? ""} onChange={(e) => setX({ ...x, secondary_label: e.target.value })} /></Field>
            <Field label="Second button link"><input className={s.input} value={x.secondary_href ?? ""} onChange={(e) => setX({ ...x, secondary_href: e.target.value })} /></Field>
            <Field label="Show from (optional)"><input className={s.input} type="datetime-local" value={x.starts_at?.slice(0, 16) ?? ""} onChange={(e) => setX({ ...x, starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
            <Field label="Show until (optional)"><input className={s.input} type="datetime-local" value={x.ends_at?.slice(0, 16) ?? ""} onChange={(e) => setX({ ...x, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
          </div>
          <ImageInput url={x.image_url ?? null} folder={`banners/${x.brand}`} label="Banner image (wide, ≥ 1600 px)" onChange={(v) => setX({ ...x, image_url: v.url, image_path: v.path })} />
          <Toggle checked={x.is_active ?? true} onChange={(v) => setX({ ...x, is_active: v })} label="Active" />
        </div>
        <div className={s.drawerFoot}>
          <button type="button" className={s.btnGhost} onClick={onClose}>Cancel</button>
          <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save banner"}</button>
        </div>
      </div>
    </div>
  );
}

export { Empty };
