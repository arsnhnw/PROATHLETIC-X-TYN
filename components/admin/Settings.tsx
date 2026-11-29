"use client";

import { useEffect, useState } from "react";
import { getSettings, saveSettings } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { WHATSAPP_NUMBER } from "@/lib/config";
import { seedSettings } from "@/lib/data/catalog";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { useI18n } from "@/lib/i18n";
import type { Brand, StoreSettings } from "@/lib/types";
import { ErrorBox, Field, Loading, PageHeader, Toggle, TranslationFields, useBrandFilter, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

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
    if (!form.store_name.trim()) return toast("err", t("a.set.needName"));
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.contact_email)) return toast("err", t("co.err.email"));
    if (!/^[A-Z]{3}$/.test(form.currency)) return toast("err", t("a.set.badCurrency"));
    const wa = form.whatsapp_number?.trim() ? normalizeWhatsAppNumber(form.whatsapp_number) : null;
    if (form.whatsapp_number?.trim() && !wa) return toast("err", t("a.set.waBad"));
    if (form.shipping_flat < 0 || form.free_shipping_threshold < 0 || form.tax_rate < 0 || form.tax_rate > 100) return toast("err", t("a.set.badNumbers"));
    setSaving(true);
    try {
      // Only send the column when the database has it (migration 006) or a number was entered.
      const waField = wa !== null || "whatsapp_number" in (all.data?.find((x) => x.brand === brand) ?? {}) ? { whatsapp_number: wa } : {};
      const { whatsapp_number: _drop, ...rest } = form;
      await saveSettings({ ...rest, ...waField, announcements: form.announcements.map((a) => a.trim()).filter(Boolean) });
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
          <h2 className={s.h3}>{t("a.set.info")}</h2>
          <div className={s.formGrid}>
            <Field label={t("a.set.name")} wide><input className={s.input} value={form.store_name} onChange={(e) => set("store_name", e.target.value)} /></Field>
            <Field label={t("a.set.tagline")} hint={t("a.ed.baseHint")} wide><input className={s.input} value={form.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} /></Field>
            <Field label={t("a.set.announce")} hint={t("a.set.announceHint")} wide>
              <textarea className={s.textarea} rows={4} value={form.announcements.join("\n")} onChange={(e) => set("announcements", e.target.value.split("\n"))} />
            </Field>
          </div>
          <TranslationFields value={form.translations} onChange={(v) => set("translations", v)} fields={[{ key: "tagline", label: t("a.set.tagline") }, { key: "announcements", label: t("a.set.announce"), list: true }]} />
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.set.contacts")}</h2>
          <div className={s.formGrid}>
            <Field label={t("form.email")}><input className={s.input} type="email" value={form.contact_email ?? ""} onChange={(e) => set("contact_email", e.target.value)} /></Field>
            <Field label={t("form.phone")}><input className={s.input} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label={t("a.set.address")} wide><input className={s.input} value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field>
            <Field label="Instagram URL" wide><input className={s.input} value={form.instagram ?? ""} onChange={(e) => set("instagram", e.target.value)} /></Field>
          </div>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.set.waTitle")}</h2>
          <div className={s.formGrid}>
            <Field label={t("a.set.waNumber")} hint={t("a.set.waHint")} wide>
              <input className={s.input} type="tel" inputMode="tel" placeholder="77001234567" value={form.whatsapp_number ?? ""} onChange={(e) => set("whatsapp_number", e.target.value)} />
            </Field>
          </div>
          <p className={s.muted}>
            {normalizeWhatsAppNumber(form.whatsapp_number)
              ? t("a.set.waOn", { link: `wa.me/${normalizeWhatsAppNumber(form.whatsapp_number)}` })
              : WHATSAPP_NUMBER ? t("a.set.waEnv") : t("a.set.waOff")}
          </p>
        </section>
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
