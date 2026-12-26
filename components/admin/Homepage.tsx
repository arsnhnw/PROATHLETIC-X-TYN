"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { getSiteSettings, saveSiteSettings } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { WHATSAPP_NUMBER } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/types";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { ErrorBox, Field, ImageInput, Loading, PageHeader, useToast, VideoInput } from "./ui";
import s from "@/styles/admin/admin.module.css";

type Key = keyof SiteSettings;

/** Main video, WhatsApp number, contacts and social links: one form, one Save button. */
export function HomepageAdmin() {
  const toast = useToast();
  const { t } = useI18n();
  const site = useAsync(getSiteSettings, []);
  const [form, setForm] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (site.data) setForm(site.data); }, [site.data]);
  const dirty = !!form && !!site.data && JSON.stringify(form) !== JSON.stringify(site.data);
  useEffect(() => {
    if (!dirty) return;
    const fn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);

  if (site.error) return <ErrorBox error={site.error} retry={site.reload} />;
  if (site.loading && !form) return <Loading />;
  if (!form) return <><PageHeader title={t("a.nav.homepage")} /><p className={s.errorBox}>{t("a.site.needMigration")} <code>supabase/migrations/20261226000008_unified_store.sql</code></p></>;

  const set = (patch: Partial<SiteSettings>) => setForm({ ...form, ...patch });
  const wa = normalizeWhatsAppNumber(form.whatsapp_number);

  async function save() {
    if (!form || !site.data) return;
    const clean = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v])) as unknown as SiteSettings;
    if (clean.whatsapp_number && !wa) return toast("err", t("a.set.waBad"));
    if (clean.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean.contact_email)) return toast("err", t("co.err.email"));
    if ([clean.instagram, clean.tiktok, clean.youtube].some((u) => u && !/^https:\/\/[^\s.]+\.\S+$/.test(u))) return toast("err", t("a.site.badSocial"));
    if ([clean.hero_video_url, clean.hero_mobile_video_url, clean.hero_poster_url].some((u) => u && !/^(\/|https?:\/\/)/.test(u))) return toast("err", t("a.vid.badLink"));
    setSaving(true);
    try {
      const saved = await saveSiteSettings({ ...clean, whatsapp_number: wa }, site.data);
      site.setData(saved);
      setForm(saved);
      toast("ok", t("a.set.saved"));
    } catch (e) {
      toast("err", e instanceof Error ? e.message : t("a.saveFailed"));
    } finally {
      setSaving(false);
    }
  }
  const text = (k: Key, label: string, extra: { hint?: string; placeholder?: string; type?: string; wide?: boolean } = {}): ReactNode => (
    <Field label={label} hint={extra.hint} wide={extra.wide}>
      <input className={s.input} type={extra.type ?? "text"} placeholder={extra.placeholder} value={(form[k] as string | null) ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
    </Field>
  );

  return (
    <>
      <PageHeader title={t("a.nav.homepage")} sub={t("a.site.sub")}>
        <Link href="/" target="_blank" className={s.btnGhost}>{t("a.viewStore")} ↗</Link>
        <button type="button" className={s.btn} onClick={save} disabled={saving || !dirty}>{saving ? t("a.saving") : t("a.save")}</button>
      </PageHeader>
      {dirty && <p className={s.warnText} role="status">{t("a.site.unsaved")}</p>}

      <section className={s.card}>
        <h2 className={s.h3}>{t("a.site.video")}</h2>
        <p className={s.muted}>{t("a.site.videoHint")}</p>
        <div className={s.grid3}>
          <VideoInput url={form.hero_video_url} folder="video/hero" label={t("a.vid.desktop")} hint={t("a.vid.desktopHint")} onChange={(v) => set({ hero_video_url: v.url, hero_video_path: v.path })} />
          <VideoInput url={form.hero_mobile_video_url} folder="video/hero" label={t("a.vid.mobile")} hint={t("a.vid.mobileHint")} onChange={(v) => set({ hero_mobile_video_url: v.url, hero_mobile_video_path: v.path })} />
          <ImageInput url={form.hero_poster_url} folder="video/hero" label={t("a.vid.poster")} hint={t("a.vid.posterHint")} onChange={(v) => set({ hero_poster_url: v.url, hero_poster_path: v.path })} />
        </div>
      </section>

      <div className={s.grid2}>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.set.waTitle")}</h2>
          {text("whatsapp_number", t("a.set.waNumber"), { hint: t("a.set.waHint"), placeholder: "+7 700 123 45 67", type: "tel" })}
          <p className={wa || (!form.whatsapp_number && WHATSAPP_NUMBER) ? s.muted : s.warnText} style={{ marginTop: 10 }}>
            {wa ? t("a.set.waOn", { link: `wa.me/${wa}` }) : form.whatsapp_number ? t("a.set.waBad") : WHATSAPP_NUMBER ? t("a.set.waEnv") : t("a.set.waOff")}
          </p>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.set.contacts")}</h2>
          <div className={s.formGrid}>
            {text("phone", t("form.phone"), { type: "tel" })}
            {text("contact_email", t("form.email"), { type: "email" })}
            {text("address", t("a.set.address"), { wide: true })}
            {text("instagram", "Instagram", { placeholder: "https://www.instagram.com/…", wide: true })}
            {text("tiktok", "TikTok", { placeholder: "https://www.tiktok.com/@…", wide: true })}
            {text("youtube", "YouTube", { placeholder: "https://www.youtube.com/@…", wide: true })}
          </div>
        </section>
      </div>
    </>
  );
}
