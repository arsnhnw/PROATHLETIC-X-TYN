"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import type { Brand } from "@/lib/types";
import type { Styles } from "./types";

export function ContactForm({ brand, styles: s, button = "Send message" }: { brand: Brand; styles: Styles; button?: string }) {
  const [state, setState] = useState<{ status: "idle" | "sending" | "ok" | "error"; message?: string }>({ status: "idle" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const message = String(fd.get("message") || "").trim();
    const subject = String(fd.get("subject") || "").trim();
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10) {
      setState({ status: "error", message: "Please fill in your name, a valid email and a message (10+ characters)." });
      return;
    }
    const sb = getSupabase();
    if (!sb) {
      setState({ status: "error", message: "The contact form is unavailable in demo mode. Please email us directly." });
      return;
    }
    setState({ status: "sending" });
    const { error } = await sb.rpc("submit_contact_message", { p_brand: brand, p_name: name, p_email: email, p_subject: subject || null, p_message: message });
    if (error) setState({ status: "error", message: error.message });
    else {
      setState({ status: "ok", message: "Thank you — we'll reply within one working day." });
      e.currentTarget.reset();
    }
  }

  return (
    <form className={s.form} onSubmit={onSubmit} noValidate>
      <label><span>Name</span><input name="name" required autoComplete="name" /></label>
      <label><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
      <label className={s.formFull}>
        <span>Subject</span>
        <select name="subject" defaultValue="">
          <option value="">General question</option>
          <option>Order & delivery</option>
          <option>Returns & exchanges</option>
          <option>Sizing</option>
          <option>Wholesale & collaborations</option>
        </select>
      </label>
      <label className={s.formFull}><span>Message</span><textarea name="message" rows={6} required /></label>
      <button type="submit" disabled={state.status === "sending"} className={s.formSubmit}>{state.status === "sending" ? "Sending…" : button}</button>
      {state.message && <p role="status" className={state.status === "ok" ? s.formOk : s.formError}>{state.message}</p>}
    </form>
  );
}
