"use client";

import { useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { deleteCategory, deleteCollection, getCollectionProductIds, listCategories, listCollections, listProducts, reorder, saveCategory, saveCollection, setCollectionProducts } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { slugify } from "@/lib/format";
import type { Brand, Category, Collection } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, ImageInput, Loading, PageHeader, Toggle, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

type ColRow = Collection & { product_count: number };

export function CollectionsAdmin() {
  const { brand } = useBrandFilter();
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
      toast("ok", "Order updated");
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Reorder failed");
    }
  }
  async function remove(c: ColRow) {
    if (!(await confirm({ title: `Delete collection “${c.name}”?`, body: "Products stay in the catalogue; they are only removed from this collection.", confirm: "Delete", danger: true }))) return;
    try {
      await deleteCollection(c.id);
      toast("ok", "Collection deleted");
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Delete failed");
    }
  }
  async function toggleVisible(c: ColRow) {
    try {
      await saveCollection({ id: c.id, brand: c.brand, slug: c.slug, name: c.name, is_visible: !c.is_visible });
      cols.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Update failed");
    }
  }

  return (
    <>
      <PageHeader title="Collections" sub="Order here = order on the storefront homepage and menus.">
        <button type="button" className={s.btn} onClick={() => setEditing({ brand: brand === "all" ? "tyn" : brand, is_visible: true, position: rows.length })}>+ New collection</button>
      </PageHeader>
      {cols.error ? <ErrorBox error={cols.error} retry={cols.reload} /> : cols.loading ? <Loading /> : rows.length === 0 ? <Empty title="No collections yet." /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Order</th><th /><th>Collection</th><th>Brand</th><th>Products</th><th>Visible</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className={s.row}>
                    <button type="button" className={s.iconBtn} onClick={() => move(c, -1)} aria-label="Move up">↑</button>
                    <button type="button" className={s.iconBtn} onClick={() => move(c, 1)} aria-label="Move down">↓</button>
                  </td>
                  <td><Img src={c.image_url} alt="" className={s.thumb} /></td>
                  <td><button type="button" className={s.strongBtn} onClick={() => setEditing(c)}>{c.name}</button><br /><small className={s.muted}>{c.subtitle} · /{c.slug}</small></td>
                  <td><BrandBadge brand={c.brand} /></td>
                  <td className={s.num}>{c.product_count}</td>
                  <td><button type="button" className={c.is_visible ? s.pillOn : s.pill} onClick={() => toggleVisible(c)}>{c.is_visible ? "Visible" : "Hidden"}</button></td>
                  <td className={s.actionsCell}>
                    <button type="button" className={s.btnLink} onClick={() => setEditing(c)}>Edit</button>
                    <button type="button" className={s.btnLinkDanger} onClick={() => remove(c)}>Delete</button>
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
  const [c, setC] = useState<Partial<ColRow> & { image_path?: string | null }>(value);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const products = useAsync(listProducts, []);
  const linked = useAsync(() => (value.id ? getCollectionProductIds(value.id) : Promise.resolve([] as string[])), [value.id]);
  const [selected, setSelected] = useState<string[] | null>(null);
  const sel = selected ?? linked.data ?? [];
  const pool = useMemo(() => (products.data ?? []).filter((p) => p.brand === c.brand && p.name.toLowerCase().includes(q.toLowerCase())), [products.data, c.brand, q]);

  async function save() {
    if (!c.name?.trim()) return toast("err", "Name is required.");
    const slug = c.slug || slugify(c.name);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return toast("err", "Invalid slug.");
    setSaving(true);
    try {
      const id = await saveCollection({ id: c.id, brand: c.brand as Brand, slug, name: c.name.trim(), subtitle: c.subtitle ?? null, description: c.description ?? null, image_url: c.image_url ?? null, image_path: c.image_path ?? null, position: c.position ?? 0, is_visible: c.is_visible ?? true });
      if (selected) await setCollectionProducts(id, selected);
      toast("ok", "Collection saved — visible on the storefront.");
      onSaved();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed";
      toast("err", msg.includes("collections_brand_slug_key") ? "Slug already used for this brand." : msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label="Edit collection">
      <div className={s.dialogOverlay} onClick={onClose} />
      <div className={s.drawer}>
        <div className={s.drawerHead}><h2 className={s.h3}>{c.id ? "Edit collection" : "New collection"}</h2><button type="button" onClick={onClose} aria-label="Close">✕</button></div>
        <div className={s.drawerBody}>
          <div className={s.formGrid}>
            <Field label="Brand">
              <select className={s.select} value={c.brand} disabled={!!c.id} onChange={(e) => { setC({ ...c, brand: e.target.value as Brand }); setSelected([]); }}>
                <option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option>
              </select>
            </Field>
            <Field label="Slug" hint="Used in the URL"><input className={s.input} value={c.slug ?? ""} placeholder={slugify(c.name ?? "")} onChange={(e) => setC({ ...c, slug: slugify(e.target.value) })} /></Field>
            <Field label="Name" wide><input className={s.input} value={c.name ?? ""} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
            <Field label="Subtitle" wide><input className={s.input} value={c.subtitle ?? ""} onChange={(e) => setC({ ...c, subtitle: e.target.value })} /></Field>
            <Field label="Description" wide><textarea className={s.textarea} rows={3} value={c.description ?? ""} onChange={(e) => setC({ ...c, description: e.target.value })} /></Field>
          </div>
          <ImageInput url={c.image_url ?? null} folder={`collections/${c.brand}`} label="Collection image" aspect="4 / 3" onChange={(v) => setC({ ...c, image_url: v.url, image_path: v.path })} />
          <Toggle checked={c.is_visible ?? true} onChange={(v) => setC({ ...c, is_visible: v })} label="Visible on storefront" />
          <h3 className={s.h3} style={{ marginTop: 20 }}>Products ({sel.length})</h3>
          <input className={s.input} placeholder="Filter products" value={q} onChange={(e) => setQ(e.target.value)} />
          {products.loading || linked.loading ? <Loading /> : (
            <ul className={s.pickList}>
              {pool.map((p) => (
                <li key={p.id}>
                  <label className={s.check}>
                    <input type="checkbox" checked={sel.includes(p.id)} onChange={(e) => setSelected(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} />
                    <Img src={p.images[0]?.url} alt="" className={s.thumbSm} /> {p.name} {!p.is_published && <small className={s.muted}>(draft)</small>}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={s.drawerFoot}>
          <button type="button" className={s.btnGhost} onClick={onClose}>Cancel</button>
          <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save collection"}</button>
        </div>
      </div>
    </div>
  );
}

export function CategoriesAdmin() {
  const { brand } = useBrandFilter();
  const toast = useToast();
  const confirm = useConfirm();
  const cats = useAsync(listCategories, []);
  const [draft, setDraft] = useState<{ brand: Brand; name: string }>({ brand: "tyn", name: "" });
  const rows = (cats.data ?? []).filter((c) => brand === "all" || c.brand === brand);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (draft.name.trim().length < 2) return toast("err", "Enter a category name.");
    try {
      await saveCategory({ brand: brand === "all" ? draft.brand : brand, name: draft.name.trim(), slug: slugify(draft.name), position: rows.length });
      setDraft({ ...draft, name: "" });
      toast("ok", "Category added");
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : "Failed");
    }
  }
  async function update(c: Category, patch: Partial<Category>) {
    try {
      await saveCategory({ ...c, ...patch });
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : "Failed");
    }
  }
  async function move(c: Category, d: number) {
    const same = (cats.data ?? []).filter((x) => x.brand === c.brand);
    const i = same.findIndex((x) => x.id === c.id);
    const j = i + d;
    if (j < 0 || j >= same.length) return;
    [same[i], same[j]] = [same[j], same[i]];
    await reorder("categories", same.map((x) => x.id)).catch(() => toast("err", "Reorder failed"));
    cats.reload();
  }
  async function remove(c: Category) {
    if (!(await confirm({ title: `Delete “${c.name}”?`, body: "Products in this category will have no category.", confirm: "Delete", danger: true }))) return;
    try {
      await deleteCategory(c.id);
      toast("ok", "Category deleted");
      cats.reload();
    } catch (err) {
      toast("err", err instanceof Error ? err.message : "Failed");
    }
  }

  return (
    <>
      <PageHeader title="Categories" sub="Categories power the shop menus and filters of each brand." />
      <form className={s.inlineForm} onSubmit={add}>
        {brand === "all" && (
          <select className={s.select} value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value as Brand })} aria-label="Brand">
            <option value="tyn">TYN</option><option value="proathletic">PROATHLETIC</option>
          </select>
        )}
        <input className={s.input} placeholder="New category name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Category name" />
        <button type="submit" className={s.btn}>Add</button>
      </form>
      {cats.error ? <ErrorBox error={cats.error} retry={cats.reload} /> : cats.loading ? <Loading /> : rows.length === 0 ? <Empty title="No categories." /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Order</th><th>Name</th><th>Slug</th><th>Brand</th><th>Visible</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className={s.row}><button type="button" className={s.iconBtn} onClick={() => move(c, -1)} aria-label="Up">↑</button><button type="button" className={s.iconBtn} onClick={() => move(c, 1)} aria-label="Down">↓</button></td>
                  <td><input className={s.inputSm} defaultValue={c.name} onBlur={(e) => e.target.value.trim() && e.target.value !== c.name && update(c, { name: e.target.value.trim() })} aria-label="Name" /></td>
                  <td><small className={s.muted}>/{c.brand}/categories/{c.slug}</small></td>
                  <td><BrandBadge brand={c.brand} /></td>
                  <td><button type="button" className={c.is_visible ? s.pillOn : s.pill} onClick={() => update(c, { is_visible: !c.is_visible })}>{c.is_visible ? "Visible" : "Hidden"}</button></td>
                  <td><button type="button" className={s.btnLinkDanger} onClick={() => remove(c)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
