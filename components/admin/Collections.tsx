"use client";

import { useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteCategory, deleteCollection, getCollectionProductIds, listCategories, listCollections, listProducts, reorder, saveCategory, saveCollection, setCollectionProducts } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { slugify } from "@/lib/format";
import { loc, useI18n } from "@/lib/i18n";
import type { Brand, Category, Collection } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, ImageInput, Loading, PageHeader, Toggle, TranslationFields, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

type ColRow = Collection & { product_count: number };

export function CollectionsAdmin() {
  const { brand } = useBrandFilter();
  const { t, lang } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const cols = useAsync(listCollections, []);
  const [editing, setEditing] = useState<Partial<ColRow> | null>(null);
  const rows = (cols.data ?? []).filter((c) => brand === "all" || c.brand === brand);

  async function move(c: ColRow, d: number) {
    const same = (cols.data ?? []).filter((x) => x.brand === c.brand);
    const i = same.findIndex((x) => x.id === c.id);
    const j = i + d;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j], same[i]];
    try {
      await reorder("collections", same.map((x) => x.id));
      toast("ok", t("a.orderUpdated"));
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
    }
  }
  async function remove(c: ColRow) {
    if (!(await confirm({ title: t("a.col.delTitle", { name: c.name }), body: t("a.col.delBody"), confirm: t("a.delete"), danger: true }))) return;
    try {
      await deleteCollection(c.id);
      toast("ok", t("a.col.deleted"));
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.deleteFailed"));
    }
  }
  async function toggleVisible(c: ColRow) {
    try {
      await saveCollection({ id: c.id, brand: c.brand, slug: c.slug, name: c.name, is_visible: !c.is_visible });
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.updateFailed"));
    }
  }

  return (
    <>
      <PageHeader title={t("nav.collections")} sub={t("a.col.sub")}>
        <button type="button" className={s.btn} onClick={() => setEditing({ brand: brand === "all" ? "tyn" : brand, is_visible: true, position: rows.length })}>+ {t("a.col.new")}</button>
      </PageHeader>
      {cols.error ? <ErrorBox error={cols.error} retry={cols.reload} /> : cols.loading ? <Loading /> : rows.length === 0 ? <Empty title={t("tyn.cols.empty")} /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t("a.order")}</th><th /><th>{t("filter.collection")}</th><th>{t("a.col.brand")}</th><th>{t("a.nav.products")}</th><th>{t("a.visible")}</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className={s.row}>
                    <button type="button" className={s.iconBtn} onClick={() => move(c, -1)} aria-label={t("a.up")}>↑</button>
                    <button type="button" className={s.iconBtn} onClick={() => move(c, 1)} aria-label={t("a.down")}>↓</button>
                  </td>
                  <td><Img src={c.image_url} alt="" className={s.thumb} /></td>
                  <td><button type="button" className={s.strongBtn} onClick={() => setEditing(c)}>{c.name}</button><br /><small className={s.muted}>{loc(c, "subtitle", lang)} · /{c.slug}</small></td>
                  <td><BrandBadge brand={c.brand} /></td>
                  <td className={s.num}>{c.product_count}</td>
                  <td><button type="button" className={c.is_visible ? s.pillOn : s.pill} onClick={() => toggleVisible(c)}>{c.is_visible ? t("a.visible") : t("a.hidden")}</button></td>
                  <td className={s.actionsCell}>
                    <button type="button" className={s.btnLink} onClick={() => setEditing(c)}>{t("a.edit")}</button>
                    <button type="button" className={s.btnLinkDanger} onClick={() => remove(c)}>{t("a.delete")}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CollectionDrawer value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); cols.reload(); }} />}
    </>
  );
}

function CollectionDrawer({ value, onClose, onSaved }: { value: Partial<ColRow>; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const { t } = useI18n();
  const [c, setC] = useState<Partial<ColRow> & { image_path?: string | null }>(value);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const products = useAsync(listProducts, []);
  const linked = useAsync(() => (value.id ? getCollectionProductIds(value.id) : Promise.resolve([] as string[])), [value.id]);
  const [selected, setSelected] = useState<string[] | null>(null);
  const sel = selected ?? linked.data ?? [];
  const pool = useMemo(() => (products.data ?? []).filter((p) => p.brand === c.brand && p.name.toLowerCase().includes(q.toLowerCase())), [products.data, c.brand, q]);

  async function save() {
    if (!c.name?.trim()) return toast("err", t("a.ed.v.name"));
    const slug = c.slug || slugify(c.name);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return toast("err", t("a.v.slug"));
    setSaving(true);
    try {
      const id = await saveCollection({ id: c.id, brand: c.brand as Brand, slug, name: c.name.trim(), subtitle: c.subtitle ?? null, description: c.description ?? null, image_url: c.image_url ?? null, image_path: c.image_path ?? null, position: c.position ?? 0, is_visible: c.is_visible ?? true, translations: c.translations ?? {} });
      if (selected) await setCollectionProducts(id, selected);
      toast("ok", t("a.col.saved"));
      onSaved();
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("a.saveFailed");
      toast("err", msg.includes("collections_brand_slug_key") ? t("a.v.slugTaken") : msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label={t("filter.collection")}>
      <div className={s.dialogOverlay} onClick={onClose} />
      <div className={s.drawer}>
        <div className={s.drawerHead}><h2 className={s.h3}>{c.id ? t("a.col.edit") : t("a.col.new")}</h2><button type="button" onClick={onClose} aria-label={t("common.close")}>✕</button></div>
        <div className={s.drawerBody}>
          <div className={s.formGrid}>
            <Field label={t("a.col.brand")}>
              <select className={s.select} value={c.brand} disabled={!!c.id} onChange={(e) => { setC({ ...c, brand: e.target.value as Brand }); setSelected([]); }}>
                <option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option>
              </select>
            </Field>
            <Field label={t("a.slug")} hint={t("a.slugHint")}><input className={s.input} value={c.slug ?? ""} placeholder={slugify(c.name ?? "")} onChange={(e) => setC({ ...c, slug: slugify(e.target.value) })} /></Field>
            <Field label={t("form.name")} hint={t("a.ed.baseHint")} wide><input className={s.input} value={c.name ?? ""} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
            <Field label={t("a.subtitle")} wide><input className={s.input} value={c.subtitle ?? ""} onChange={(e) => setC({ ...c, subtitle: e.target.value })} /></Field>
            <Field label={t("pdp.description")} wide><textarea className={s.textarea} rows={3} value={c.description ?? ""} onChange={(e) => setC({ ...c, description: e.target.value })} /></Field>
          </div>
          <TranslationFields value={c.translations} onChange={(v) => setC({ ...c, translations: v })} fields={[{ key: "name", label: t("form.name") }, { key: "subtitle", label: t("a.subtitle") }, { key: "description", label: t("pdp.description"), multiline: true }]} />
          <ImageInput url={c.image_url ?? null} folder={`collections/${c.brand}`} label={t("a.col.image")} aspect="4 / 3" onChange={(v) => setC({ ...c, image_url: v.url, image_path: v.path })} />
          <Toggle checked={c.is_visible ?? true} onChange={(v) => setC({ ...c, is_visible: v })} label={t("a.visibleOnStore")} />
          <h3 className={s.h3} style={{ marginTop: 20 }}>{t("a.nav.products")} ({sel.length})</h3>
          <input className={s.input} placeholder={t("a.filterProducts")} value={q} onChange={(e) => setQ(e.target.value)} />
          {products.loading || linked.loading ? <Loading /> : (
            <ul className={s.pickList}>
              {pool.map((p) => (
                <li key={p.id}>
                  <label className={s.check}>
                    <input type="checkbox" checked={sel.includes(p.id)} onChange={(e) => setSelected(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} />
                    <Img src={p.images[0]?.url} alt="" className={s.thumbSm} /> {p.name} {!p.is_published && <small className={s.muted}>({t("a.draft")})</small>}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={s.drawerFoot}>
          <button type="button" className={s.btnGhost} onClick={onClose}>{t("a.cancel")}</button>
          <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? t("a.saving") : t("a.save")}</button>
        </div>
      </div>
    </div>
  );
}

export function CategoriesAdmin() {
  const { brand } = useBrandFilter();
  const { t, lang } = useI18n();
  const [trEdit, setTrEdit] = useState<Category | null>(null);
  const toast = useToast();
  const confirm = useConfirm();
  const cats = useAsync(listCategories, []);
  const [draft, setDraft] = useState<{ brand: Brand; name: string }>({ brand: "tyn", name: "" });
  const rows = (cats.data ?? []).filter((c) => brand === "all" || c.brand === brand);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (draft.name.trim().length < 2) return toast("err", t("a.cat.need"));
    try {
      await saveCategory({ brand: brand === "all" ? draft.brand : brand, name: draft.name.trim(), slug: slugify(draft.name), position: rows.length });
      setDraft({ ...draft, name: "" });
      toast("ok", t("a.cat.added"));
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : t("a.updateFailed"));
    }
  }
  async function update(c: Category, patch: Partial<Category>) {
    try {
      await saveCategory({ ...c, ...patch });
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : t("a.updateFailed"));
    }
  }
  async function move(c: Category, d: number) {
    const same = (cats.data ?? []).filter((x) => x.brand === c.brand);
    const i = same.findIndex((x) => x.id === c.id);
    const j = i + d;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j], same[i]];
    await reorder("categories", same.map((x) => x.id)).catch(() => toast("err", t("a.updateFailed")));
    cats.reload();
  }
  async function remove(c: Category) {
    if (!(await confirm({ title: t("a.cat.delTitle", { name: c.name }), body: t("a.cat.delBody"), confirm: t("a.delete"), danger: true }))) return;
    try {
      await deleteCategory(c.id);
      toast("ok", t("a.cat.deleted"));
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : t("a.deleteFailed"));
    }
  }

  return (
    <>
      <PageHeader title={t("a.nav.categories")} sub={t("a.cat.sub")} />
      <form className={s.inlineForm} onSubmit={add}>
        {brand === "all" && (
          <select className={s.select} value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value as Brand })} aria-label={t("a.col.brand")}>
            <option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option>
          </select>
        )}
        <input className={s.input} placeholder={t("a.cat.newName")} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label={t("form.name")} />
        <button type="submit" className={s.btn}>{t("a.add")}</button>
      </form>
      {cats.error ? <ErrorBox error={cats.error} retry={cats.reload} /> : cats.loading ? <Loading /> : rows.length === 0 ? <Empty title={t("a.cat.none")} /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t("a.order")}</th><th>{t("form.name")} (EN)</th><th>RU / KZ</th><th>Slug</th><th>{t("a.col.brand")}</th><th>{t("a.visible")}</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className={s.row}><button type="button" className={s.iconBtn} onClick={() => move(c, -1)} aria-label={t("a.up")}>↑</button><button type="button" className={s.iconBtn} onClick={() => move(c, 1)} aria-label={t("a.down")}>↓</button></td>
                  <td><input className={s.inputSm} defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && update(c, { name: e.target.value.trim() })} aria-label={t("form.name")} /></td>
                  <td><button type="button" className={s.btnLink} onClick={() => setTrEdit(c)}>{loc(c, "name", lang === "en" ? "ru" : lang)} ✎</button></td>
                  <td><small className={s.muted}>/{c.brand}/categories/{c.slug}</small></td>
                  <td><BrandBadge brand={c.brand} /></td>
                  <td><button type="button" className={c.is_visible ? s.pillOn : s.pill} onClick={() => update(c, { is_visible: !c.is_visible })}>{c.is_visible ? t("a.visible") : t("a.hidden")}</button></td>
                  <td><button type="button" className={s.btnLinkDanger} onClick={() => remove(c)}>{t("a.delete")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {trEdit && (
        <div className={s.dialogRoot} role="dialog" aria-modal="true">
          <div className={s.dialogOverlay} onClick={() => setTrEdit(null)} />
          <div className={s.dialog}>
            <h2>{trEdit.name}</h2>
            <TranslationFields value={trEdit.translations} onChange={(v) => setTrEdit({ ...trEdit, translations: v })} fields={[{ key: "name", label: t("form.name") }, { key: "description", label: t("pdp.description"), multiline: true }]} />
            <div className={s.dialogActions}>
              <button type="button" className={s.btnGhost} onClick={() => setTrEdit(null)}>{t("a.cancel")}</button>
              <button type="button" className={s.btn} onClick={async () => { await update(trEdit, { translations: trEdit.translations }); setTrEdit(null); toast("ok", t("a.savedShort")); }}>{t("a.save")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
