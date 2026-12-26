"use client";

import Link from "next/link";
import { useState } from "react";
import { Img } from "@/components/shared/Img";
import { deletePartner, listPartners, reorder, savePartner } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { useI18n } from "@/lib/i18n";
import type { Brand, Partner } from "@/lib/types";
import { Empty, ErrorBox, Field, ImageInput, Loading, PageHeader, Toggle, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

/** The table keeps a brand list; the store is one now, so partners are saved for both. */
const ALL: Brand[] = ["tyn", "proathletic"];

/** Logos in the "Our partners" block of the store. The order here is the order on the site. */
export function PartnersAdmin() {
  const { t } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const list = useAsync(listPartners, []);
  const [editing, setEditing] = useState<Partial<Partner> | null>(null);

  const all = list.data ?? [];

  async function move(p: Partner, d: number) {
    const ids = all.map((x) => x.id);
    const i = ids.indexOf(p.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    list.setData(ids.map((id) => all.find((x) => x.id === id) as Partner));
    try {
      await reorder("partners", ids);
    } catch {
      toast("err", t("a.updateFailed"));
    }
    list.reload();
  }
  async function toggleActive(p: Partner) {
    try {
      await savePartner({ id: p.id, name: p.name, brands: p.brands, is_active: !p.is_active });
      toast("ok", `${p.name}: ${!p.is_active ? t("a.on") : t("a.off")}`);
      list.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
    }
  }
  async function remove(p: Partner) {
    if (!(await confirm({ title: t("a.ptn.delTitle", { name: p.name }), body: t("a.ptn.delBody"), confirm: t("a.delete"), danger: true }))) return;
    try {
      await deletePartner(p);
      toast("ok", t("a.ptn.deleted"));
      list.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.deleteFailed"));
    }
  }

  if (list.error) return <ErrorBox error={list.error} retry={list.reload} />;
  if (list.loading && !list.data) return <Loading />;

  return (
    <>
      <PageHeader title={t("a.nav.partners")} sub={t("a.ptn.sub")}>
        <Link href="/#partners" target="_blank" className={s.btnGhost}>{t("a.viewStore")} ↗</Link>
        <button
          type="button"
          className={s.btn}
          onClick={() => setEditing({ is_active: true, is_placeholder: false, position: all.length })}
        >
          + {t("a.ptn.new")}
        </button>
      </PageHeader>

      <section className={s.card}>
        {all.length === 0 ? (
          <Empty title={t("a.ptn.none")} />
        ) : (
          <ul className={s.bannerList}>
            {all.map((p, k) => (
              <li key={p.id} className={!p.is_active ? s.rowMuted : ""}>
                <span className={s.partnerThumb}>{p.logo_url ? <Img src={p.logo_url} alt="" /> : <b>{p.name}</b>}</span>
                <div>
                  <b>{p.name}</b>
                  {p.is_placeholder && <span className={s.badge}>{t("a.ptn.placeholder")}</span>}
                  {p.website_url && <small className={s.muted}>{p.website_url}</small>}
                </div>
                <div className={s.row}>
                  <button type="button" className={s.iconBtn} onClick={() => move(p, -1)} disabled={k === 0} aria-label={t("a.up")}>↑</button>
                  <button type="button" className={s.iconBtn} onClick={() => move(p, 1)} disabled={k === all.length - 1} aria-label={t("a.down")}>↓</button>
                  <button type="button" className={p.is_active ? s.pillOn : s.pill} onClick={() => toggleActive(p)}>{p.is_active ? t("a.ed.active") : t("a.off")}</button>
                  <button type="button" className={s.btnLink} onClick={() => setEditing(p)}>{t("a.edit")}</button>
                  <button type="button" className={s.btnLinkDanger} onClick={() => remove(p)}>{t("a.delete")}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className={s.muted} style={{ marginTop: 14 }}>{t("a.ptn.liveNote")}</p>
      </section>

      {editing && <PartnerDrawer value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} />}
    </>
  );
}

function PartnerDrawer({ value, onClose, onSaved }: { value: Partial<Partner>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { t } = useI18n();
  const [x, setX] = useState<Partial<Partner>>(value);
  const [saving, setSaving] = useState(false);

  async function save() {
    const name = x.name?.trim();
    if (!name) return toast("err", t("a.ptn.needName"));
    const url = x.website_url?.trim() || null;
    if (url && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(url)) return toast("err", t("a.ptn.badUrl"));
    setSaving(true);
    try {
      await savePartner({
        id: x.id,
        name,
        brands: ALL,
        website_url: url,
        description: x.description?.trim() || null,
        logo_url: x.logo_url ?? null,
        logo_path: x.logo_path ?? null,
        is_active: x.is_active ?? true,
        is_placeholder: x.is_placeholder ?? false,
        position: x.position ?? 0,
        translations: x.translations ?? {},
      });
      toast("ok", t("a.ptn.saved"));
      onSaved();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label={x.id ? t("a.ptn.edit") : t("a.ptn.new")}>
      <div className={s.dialogOverlay} onClick={onClose} />
      <div className={s.drawer}>
        <div className={s.drawerHead}>
          <h2 className={s.h3}>{x.id ? t("a.ptn.edit") : t("a.ptn.new")}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")}>✕</button>
        </div>
        <div className={s.drawerBody}>
          <div className={s.formGrid}>
            <Field label={t("a.ptn.name")} wide><input className={s.input} value={x.name ?? ""} maxLength={120} onChange={(e) => setX({ ...x, name: e.target.value })} /></Field>
            <Field label={t("a.ptn.website")} hint={t("a.ptn.websiteHint")} wide>
              <input className={s.input} type="url" inputMode="url" placeholder="https://" value={x.website_url ?? ""} onChange={(e) => setX({ ...x, website_url: e.target.value })} />
            </Field>
          </div>
          <ImageInput url={x.logo_url ?? null} folder="partners" label={t("a.ptn.logo")} hint={t("a.ptn.logoHint")} aspect="16 / 9" contain onChange={(v) => setX({ ...x, logo_url: v.url, logo_path: v.path })} />
          <Toggle checked={x.is_active ?? true} onChange={(v) => setX({ ...x, is_active: v })} label={t("a.ed.active")} />
          <Toggle checked={x.is_placeholder ?? false} onChange={(v) => setX({ ...x, is_placeholder: v })} label={t("a.ptn.isPlaceholder")} />
        </div>
        <div className={s.drawerFoot}>
          <button type="button" className={s.btnGhost} onClick={onClose}>{t("a.cancel")}</button>
          <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? t("a.saving") : t("a.save")}</button>
        </div>
      </div>
    </div>
  );
}
