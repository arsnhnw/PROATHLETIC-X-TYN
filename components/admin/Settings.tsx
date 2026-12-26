"use client";

import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { seedSettings } from "@/lib/data/catalog";
import { useI18n } from "@/lib/i18n";
import type { Brand, StoreSettings } from "@/lib/types";
import { ErrorBox, Field, Loading, PageHeader, Toggle, useBrandFilter, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

/** Delivery price, currency and VAT for the on-site checkout (contacts and WhatsApp are on the Homepage screen). */
export function SettingsAdmin() {
  const { brand: filter } = useBrandFilter();
  const [brand, setBrand] = useState<Brand>(filter === "all" ? "tyn" : filter);
  const toast = useToast();
  const { t } = useI18n();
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
    if (!/^[A-Z]{3}$/.test(form.currency)) return toast("err", t("a.set.badCurrency"));
    if (form.shipping_flat < 0 || form.free_shipping_threshold < 0 || form.tax_rate < 0 || form.tax_rate > 100) return toast("err", t("a.set.badNumbers"));
    setSaving(true);
    try {
      await saveSettings(form);
      toast("ok", t("a.set.saved"));
      all.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title={t("a.nav.settings")} sub={t("a.set.sub")}>
        <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? t("a.saving") : t("a.save")}</button>
      </PageHeader>
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["tyn", "proathletic"] as const).map((b) => <button key={b} type="button" aria-pressed={brand === b} className={brand === b ? s.segOn : ""} onClick={() => setBrand(b)}>{b === "tyn" ? "TYN" : "PROATHLETIC"}</button>)}
      </div>
      <div className={s.grid2}>
        <section className={s.card}>
          <h2 className={s.h3}>{t("nav.shipping")}</h2>
          <div className={s.formGrid}>
            <Field label={t("a.set.flat")}><input className={s.input} type="number" min={0} value={form.shipping_flat} onChange={(e) => set("shipping_flat", Number(e.target.value))} /></Field>
            <Field label={t("a.set.freeFrom")}><input className={s.input} type="number" min={0} value={form.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", Number(e.target.value))} /></Field>
          </div>
          <p className={s.muted}>{t("a.set.mixedNote")}</p>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.set.currencyTax")}</h2>
          <div className={s.formGrid}>
            <Field label={t("a.set.currency")}><input className={s.input} value={form.currency} maxLength={3} onChange={(e) => set("currency", e.target.value.toUpperCase())} /></Field>
            <Field label={t("a.set.vat")}><input className={s.input} type="number" min={0} max={100} step={0.5} value={form.tax_rate} onChange={(e) => set("tax_rate", Number(e.target.value))} /></Field>
          </div>
          <Toggle checked={form.tax_included} onChange={(v) => set("tax_included", v)} label={t("a.set.vatIncl")} />
        </section>
      </div>
    </>
  );
}
