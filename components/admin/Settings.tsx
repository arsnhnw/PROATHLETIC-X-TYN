"use client";

import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { seedSettings } from "@/lib/data/catalog";
import type { Brand, StoreSettings } from "@/lib/types";
import { ErrorBox, Field, Loading, PageHeader, Toggle, useBrandFilter, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function SettingsAdmin() {
  const { brand: filter } = useBrandFilter();
  const [brand, setBrand] = useState<Brand>(filter === "all" ? "tyn" : filter);
  const toast = useToast();
  const all = useAsync(getSettings, []);
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!all.data) return;
    setForm(all.data.find((x) => x.brand === brand) ?? { ...seedSettings(brand) });
  }, [all.data, brand]);

  if (all.error) return <ErrorBox error={all.error} retry={all.reload} />;
  if (all.loading || !form) return <Loading />;
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setForm({ ...form, [k]: v });

  async function save() {
    if (!form) return;
    if (!form.store_name.trim()) return toast("err", "Store name is required.");
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.contact_email)) return toast("err", "Invalid contact email.");
    if (!/^[A-Z]{3}$/.test(form.currency)) return toast("err", "Currency must be a 3-letter ISO code (e.g. KZT).");
    if (form.shipping_flat < 0 || form.free_shipping_threshold < 0 || form.tax_rate < 0 || form.tax_rate > 100) return toast("err", "Check shipping and tax values.");
    setSaving(true);
    try {
      await saveSettings({ ...form, announcements: form.announcements.map((a) => a.trim()).filter(Boolean) });
      toast("ok", "Settings saved — storefront updated.");
      all.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Store settings" sub="Each brand has its own settings.">
        <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
      </PageHeader>
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["tyn", "proathletic"] as const).map((b) => <button key={b} type="button" aria-pressed={brand === b} className={brand === b ? s.segOn : ""} onClick={() => setBrand(b)}>{b === "tyn" ? "TYN" : "PROATHLETIC"}</button>)}
      </div>
      <div className={s.grid2}>
        <section className={s.card}>
          <h2 className={s.h3}>Store information</h2>
          <div className={s.formGrid}>
            <Field label="Store name" wide><input className={s.input} value={form.store_name} onChange={(e) => set("store_name", e.target.value)} /></Field>
            <Field label="Tagline" wide><input className={s.input} value={form.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} /></Field>
            <Field label="Announcement bar (one message per line)" hint="Rotates in the top bar of the storefront" wide>
              <textarea className={s.textarea} rows={4} value={form.announcements.join("\n")} onChange={(e) => set("announcements", e.target.value.split("\n"))} />
            </Field>
          </div>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>Contact details</h2>
          <div className={s.formGrid}>
            <Field label="Email"><input className={s.input} type="email" value={form.contact_email ?? ""} onChange={(e) => set("contact_email", e.target.value)} /></Field>
            <Field label="Phone"><input className={s.input} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Address" wide><input className={s.input} value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="Instagram URL" wide><input className={s.input} value={form.instagram ?? ""} onChange={(e) => set("instagram", e.target.value)} /></Field>
          </div>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>Shipping</h2>
          <div className={s.formGrid}>
            <Field label="Flat delivery fee"><input className={s.input} type="number" min={0} value={form.shipping_flat} onChange={(e) => set("shipping_flat", Number(e.target.value))} /></Field>
            <Field label="Free delivery from"><input className={s.input} type="number" min={0} value={form.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", Number(e.target.value))} /></Field>
          </div>
          <p className={s.muted}>Mixed TYN + PROATHLETIC bags use the cheaper flat fee and the lower free-delivery threshold. Enforced in the database at checkout.</p>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>Currency & tax</h2>
          <div className={s.formGrid}>
            <Field label="Currency (ISO)"><input className={s.input} value={form.currency} maxLength={3} onChange={(e) => set("currency", e.target.value.toUpperCase())} /></Field>
            <Field label="VAT rate %"><input className={s.input} type="number" min={0} max={100} step={0.5} value={form.tax_rate} onChange={(e) => set("tax_rate", Number(e.target.value))} /></Field>
          </div>
          <Toggle checked={form.tax_included} onChange={(v) => set("tax_included", v)} label="Prices include VAT" />
        </section>
      </div>
    </>
  );
}
