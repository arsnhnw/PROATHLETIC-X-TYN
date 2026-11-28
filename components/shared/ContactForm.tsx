"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase/client";
import type { Brand } from "@/lib/types";
import type { Styles } from "./types";

export function ContactForm({ brand, styles: s, button = "contact.send" }: { brand: Brand; styles: Styles; button?: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<{ status: "idle" | "sending" | "ok" | "error"; message?: string }>({ status: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const message = String(fd.get("message") || "").trim();
    const subject = String(fd.get("subject") || "").trim();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
      setState({ status: "error", message: t("contact.invalid") });
      return;
    }
    const sb = getSupabase();
    if (!sb) {
      setState({ status: "error", message: t("contact.demo") });
      return;
    }
    setState({ status: "sending" });
    const { error } = await sb.rpc("submit_contact_message", { p_brand: brand, p_name: name, p_email: email, p_subject: subject || null, p_message: message });
    if (error) setState({ status: "error", message: error.message });
    else {
      setState({ status: "ok", message: t("contact.ok") });
      e.currentTarget.reset();
    }
  }

  return (
    <form className={s.form} onSubmit={onSubmit} noValidate>
      <label><span>{t("form.name")}</span><input name="name" required autoComplete="name" /></label>
      <label><span>{t("form.email")}</span><input name="email" type="email" required autoComplete="email" /></label>
      <label className={s.formFull}>
        <span>{t("contact.subject")}</span>
        <select name="subject" defaultValue="">
          <option value="">{t("contact.s0")}</option>
          <option value="Order & delivery">{t("contact.s1")}</option>
          <option value="Returns & exchanges">{t("contact.s2")}</option>
          <option value="Sizing">{t("contact.s3")}</option>
          <option value="Wholesale & collaborations">{t("contact.s4")}</option>
        </select>
      </label>
      <label className={s.formFull}><span>{t("contact.message")}</span><textarea name="message" rows={6} required /></label>
      <button type="submit" disabled={state.status === "sending"} className={s.formSubmit}>{state.status === "sending" ? t("contact.sending") : t(button)}</button>
      {state.message && <p role="status" className={state.status === "ok" ? s.formOk : s.formError}>{state.message}</p>}
    </form>
  );
}
