"use client";

import { useState } from "react";
import { subscribeNewsletter } from "@/lib/data/catalog";
import { useI18n } from "@/lib/i18n";
import type { Brand } from "@/lib/types";
import type { Styles } from "./types";

/** button / placeholder are i18n keys. */
export function NewsletterForm({ brand, styles: s, button = "news.subscribe", placeholder = "news.placeholder" }: { brand: Brand | null; styles: Styles; button?: string; placeholder?: string }) {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ status: "idle" | "loading" | "ok" | "error"; message?: string }>({ status: "idle" });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "loading" });
    const res = await subscribeNewsletter(email, brand);
    setState({ status: res.ok ? "ok" : "error", message: res.raw ?? t(res.message) });
    if (res.ok) setEmail("");
  }

  return (
    <form className={s.newsForm} onSubmit={onSubmit} noValidate>
      <label className={s.srOnly} htmlFor={`nl-${brand ?? "all"}`}>{t("form.email")}</label>
      <input id={`nl-${brand ?? "all"}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t(placeholder)} autoComplete="email" />
      <button type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? "…" : t(button)}</button>
      {state.message && (
        <p className={state.status === "ok" ? s.newsOk : s.newsError} role="status">{state.message}</p>
      )}
    </form>
  );
}
