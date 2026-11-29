"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteBanner, getSettings, listBanners, listProducts, reorder, saveBanner, saveSettings, setProductFlags } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { loc, useI18n } from "@/lib/i18n";
import type { Banner, Brand, HomeSections } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, ImageInput, Loading, PageHeader, Toggle, TranslationFields, useBrandFilter, useConfirm, useToast, VideoInput } from "./ui";
import s from "@/styles/admin/admin.module.css";

/** label / hint are i18n keys. */
const PLACEMENTS: { value: Banner["placement"]; label: string; hint: string }[] = [
  { value: "hero", label: "a.hp.hero", hint: "a.hp.heroHint" },
  { value: "campaign", label: "a.hp.campaign", hint: "a.hp.campaignHint" },
  { value: "promo", label: "a.hp.promo", hint: "a.hp.promoHint" },
  { value: "story", label: "a.hp.story", hint: "a.hp.storyHint" },
  { value: "video", label: "a.hp.video", hint: "a.hp.videoHint" },
  { value: "partners", label: "a.hp.partnersBg", hint: "a.hp.partnersBgHint" },
];
/** Placements that can play a video (with the image as poster / fallback). */
const VIDEO_PLACEMENTS: Banner["placement"][] = ["hero", "video", "partners"];
const SECTION_KEYS: (keyof HomeSections)[] = ["hero", "marquee", "collections", "new_arrivals", "video", "campaign", "bestsellers", "story", "promo", "partners", "newsletter"];

export function HomepageAdmin() {
  const { brand: filter } = useBrandFilter();
  const brand: Brand = filter === "all" ? "tyn" : filter;
  const [tab, setTab] = useState<Brand>(brand);
  const toast = useToast();
  const { t, lang } = useI18n();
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
      toast("ok", `${t(`a.sec.${key}`)}: ${v ? t("a.on") : t("a.off")} · ${b === "tyn" ? "TYN" : "PROATHLETIC"}`);
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
      settings.reload();
    }
  }
  async function move(x: Banner, d: number) {
    const same = (banners.data ?? []).filter((y) => y.brand === x.brand && y.placement === x.placement);
    const i = same.findIndex((y) => y.id === x.id);
    const j = i + d;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j], same[i]];
    await reorder("banners", same.map((y) => y.id)).catch(() => toast("err", t("a.updateFailed")));
    banners.reload();
  }
  async function remove(x: Banner) {
    if (!(await confirm({ title: t("a.hp.delTitle", { name: x.title }), confirm: t("a.delete"), danger: true }))) return;
    try {
      await deleteBanner(x.id);
      toast("ok", t("a.hp.deleted"));
      banners.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.deleteFailed"));
    }
  }
  async function toggleActive(x: Banner) {
    try {
      await saveBanner({ ...x, is_active: !x.is_active });
      banners.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
    }
  }
  async function toggleFeatured(id: string, v: boolean) {
    products.setData((list) => (list ?? []).map((p) => (p.id === id ? { ...p, is_featured: v } : p)));
    try {
      await setProductFlags(id, { is_featured: v });
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
      products.reload();
    }
  }

  if (banners.error) return <ErrorBox error={banners.error} retry={banners.reload} />;
  if (banners.loading || settings.loading) return <Loading />;

  return (
    <>
      <PageHeader title={t("a.nav.homepage")} sub={t("a.hp.sub")}>
        <Link href={`/${b}/`} target="_blank" className={s.btnGhost}>{t("a.preview")} {b === "tyn" ? "TYN" : "PROATHLETIC"} ↗</Link>
        <button type="button" className={s.btn} onClick={() => setEditing({ brand: b, placement: "hero", is_active: true, position: 99 })}>+ {t("a.hp.new")}</button>
      </PageHeader>
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["tyn", "proathletic"] as const).map((x) => <button key={x} type="button" aria-pressed={tab === x} className={tab === x ? s.segOn : ""} onClick={() => setTab(x)}>{x === "tyn" ? "TYN" : "PROATHLETIC"}</button>)}
      </div>

      {PLACEMENTS.map((pl) => {
        const list = (banners.data ?? []).filter((x) => x.brand === b && x.placement === pl.value);
        return (
          <section key={pl.value} className={s.card}>
            <div className={s.cardHead}>
              <div><h2 className={s.h3}>{t(pl.label)}</h2><p className={s.muted}>{t(pl.hint)}</p></div>
              <button type="button" className={s.btnGhost} onClick={() => setEditing({ brand: b, placement: pl.value, is_active: true, position: list.length })}>+ {t("a.add")}</button>
            </div>
            {list.length === 0 ? <p className={s.muted}>{t("a.hp.empty")}</p> : (
              <ul className={s.bannerList}>
                {list.map((x) => (
                  <li key={x.id} className={!x.is_active ? s.rowMuted : ""}>
                    <Img src={x.image_url} alt="" className={s.bannerThumb} />
                    <div><b>{x.video_url && <span className={s.badge} title={t("a.vid.has")}>▶ {t("a.vid.badge")}</span>} {loc(x, "title", lang)}</b><p className={s.muted}>{loc(x, "subtitle", lang)}</p><small className={s.muted}>{loc(x, "cta_label", lang)} → {x.cta_href}</small></div>
                    <div className={s.row}>
                      <button type="button" className={s.iconBtn} onClick={() => move(x, -1)} aria-label={t("a.up")}>↑</button>
                      <button type="button" className={s.iconBtn} onClick={() => move(x, 1)} aria-label={t("a.down")}>↓</button>
                      <button type="button" className={x.is_active ? s.pillOn : s.pill} onClick={() => toggleActive(x)}>{x.is_active ? t("a.ed.active") : t("a.off")}</button>
                      <button type="button" className={s.btnLink} onClick={() => setEditing(x)}>{t("a.edit")}</button>
                      <button type="button" className={s.btnLinkDanger} onClick={() => remove(x)}>{t("a.delete")}</button>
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
          <h2 className={s.h3}>{t("a.hp.sections")}</h2>
          {st ? SECTION_KEYS.map((k) => (
            <Toggle key={k} checked={st.sections?.[k] !== false} onChange={(v) => toggleSection(k, v)} label={t(`a.sec.${k}`)} />
          )) : <p className={s.muted}>{t("a.hp.noSettings")}</p>}
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.hp.featured")}</h2>
          <p className={s.muted}>{t("a.hp.featuredHint")}</p>
          {products.loading ? <Loading /> : (
            <ul className={s.pickList}>
              {(products.data ?? []).filter((p) => p.brand === b).map((p) => (
                <li key={p.id}>
                  <label className={s.check}>
                    <input type="checkbox" checked={p.is_featured} onChange={(e) => toggleFeatured(p.id, e.target.checked)} />
                    <Img src={p.images[0]?.url} alt="" className={s.thumbSm} /> {loc(p, "name", lang)}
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
  const { t } = useI18n();
  const [x, setX] = useState<Partial<Banner> & { image_path?: string | null; video_path?: string | null; mobile_video_path?: string | null; starts_at?: string | null; ends_at?: string | null }>(value);
  const canVideo = VIDEO_PLACEMENTS.includes(x.placement as Banner["placement"]);
  const [saving, setSaving] = useState(false);
  async function save() {
    if (!x.title?.trim()) return toast("err", t("a.hp.needTitle"));
    for (const h of [x.cta_href, x.secondary_href]) if (h && !/^(\/|https:\/\/)/.test(h)) return toast("err", t("a.hp.badLink"));
    for (const h of [x.video_url, x.mobile_video_url]) if (h && !/^(\/|https:\/\/)/.test(h)) return toast("err", t("a.vid.badLink"));
    if (!x.image_url) return toast("err", t(canVideo ? "a.vid.needPoster" : "a.hp.needImage"));
    if ((x.placement === "video" || x.placement === "partners") && !x.video_url) return toast("err", t("a.vid.need"));
    setSaving(true);
    try {
      // Video fields only apply to hero / video placements.
      const video: Partial<Banner> & { video_path?: null; mobile_video_path?: null } = canVideo ? {} : { video_url: null, video_path: null, mobile_video_url: null, mobile_video_path: null };
      await saveBanner({ ...(x as Banner), ...video, brand: x.brand as Brand, placement: x.placement as Banner["placement"], title: x.title.trim(), starts_at: x.starts_at || null, ends_at: x.ends_at || null } as unknown as Banner & { brand: Brand });
      toast("ok", t("a.hp.saved"));
      onSaved();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.saveFailed"));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label={t("a.hp.edit")}>
      <div className={s.dialogOverlay} onClick={onClose} />
      <div className={s.drawer}>
        <div className={s.drawerHead}><h2 className={s.h3}>{x.id ? t("a.hp.edit") : t("a.hp.new")} <BrandBadge brand={x.brand ?? null} /></h2><button type="button" onClick={onClose} aria-label={t("common.close")}>✕</button></div>
        <div className={s.drawerBody}>
          <div className={s.formGrid}>
            <Field label={t("a.hp.placement")}>
              <select className={s.select} value={x.placement} onChange={(e) => setX({ ...x, placement: e.target.value as Banner["placement"] })}>
                {PLACEMENTS.map((p) => <option key={p.value} value={p.value}>{t(p.label)}</option>)}
              </select>
            </Field>
            <Field label={t("a.col.brand")}>
              <select className={s.select} value={x.brand} onChange={(e) => setX({ ...x, brand: e.target.value as Brand })}><option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option></select>
            </Field>
            <Field label={t("a.hp.title")} hint={t("a.ed.baseHint")} wide><input className={s.input} value={x.title ?? ""} onChange={(e) => setX({ ...x, title: e.target.value })} /></Field>
            <Field label={t("a.hp.text")} wide><textarea className={s.textarea} rows={3} value={x.subtitle ?? ""} onChange={(e) => setX({ ...x, subtitle: e.target.value })} /></Field>
            <Field label={t("a.hp.btn")}><input className={s.input} value={x.cta_label ?? ""} onChange={(e) => setX({ ...x, cta_label: e.target.value })} /></Field>
            <Field label={t("a.hp.btnLink")}><input className={s.input} value={x.cta_href ?? ""} placeholder="/tyn/collections/belgi/" onChange={(e) => setX({ ...x, cta_href: e.target.value })} /></Field>
            <Field label={t("a.hp.btn2")}><input className={s.input} value={x.secondary_label ?? ""} onChange={(e) => setX({ ...x, secondary_label: e.target.value })} /></Field>
            <Field label={t("a.hp.btn2Link")}><input className={s.input} value={x.secondary_href ?? ""} onChange={(e) => setX({ ...x, secondary_href: e.target.value })} /></Field>
            <Field label={t("a.hp.from")}><input className={s.input} type="datetime-local" value={x.starts_at?.slice(0, 16) ?? ""} onChange={(e) => setX({ ...x, starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
            <Field label={t("a.hp.until")}><input className={s.input} type="datetime-local" value={x.ends_at?.slice(0, 16) ?? ""} onChange={(e) => setX({ ...x, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null })} /></Field>
          </div>
          <TranslationFields value={x.translations} onChange={(v) => setX({ ...x, translations: v })} fields={[{ key: "title", label: t("a.hp.title") }, { key: "subtitle", label: t("a.hp.text"), multiline: true }, { key: "cta_label", label: t("a.hp.btn") }, { key: "secondary_label", label: t("a.hp.btn2") }]} />
          {canVideo && (
            <>
              <VideoInput url={x.video_url ?? null} folder={`video/${x.brand}`} label={t("a.vid.desktop")} hint={t("a.vid.desktopHint")} onChange={(v) => setX({ ...x, video_url: v.url, video_path: v.path })} />
              <VideoInput url={x.mobile_video_url ?? null} folder={`video/${x.brand}`} label={t("a.vid.mobile")} hint={t("a.vid.mobileHint")} onChange={(v) => setX({ ...x, mobile_video_url: v.url, mobile_video_path: v.path })} />
            </>
          )}
          <ImageInput url={x.image_url ?? null} folder={`banners/${x.brand}`} label={canVideo ? t("a.vid.poster") : t("a.hp.image")} hint={canVideo ? t("a.vid.posterHint") : undefined} onChange={(v) => setX({ ...x, image_url: v.url, image_path: v.path })} />
          <Toggle checked={x.is_active ?? true} onChange={(v) => setX({ ...x, is_active: v })} label={t("a.ed.active")} />
        </div>
        <div className={s.drawerFoot}>
          <button type="button" className={s.btnGhost} onClick={onClose}>{t("a.cancel")}</button>
          <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? t("a.saving") : t("a.save")}</button>
        </div>
      </div>
    </div>
  );
}

export { Empty };
