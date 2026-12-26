"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { currentAdmin, sendMagicLink, sendPasswordReset, signIn } from "@/lib/admin/api";
import { BASE_PATH, isSupabaseConfigured } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "@/components/shared/LangSwitch";
import s from "@/styles/admin/admin.module.css";

/** Sign-in only. There is intentionally no sign-up: admins are granted in SQL. */
export function AdminLogin() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    currentAdmin().then((a) => a?.isAdmin && router.replace("/admin/")).catch(() => undefined);
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await signIn(email.trim(), password);
      const a = await currentAdmin();
      if (!a?.isAdmin) setMsg({ tone: "err", text: t("a.login.noAdmin") });
      else router.replace("/admin/");
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? (err.message === "Invalid login credentials" ? t("a.login.invalid") : err.message) : t("a.login.failed") });
    } finally {
      setBusy(false);
    }
  }
  async function magic() {
    if (!email.trim()) return setMsg({ tone: "err", text: t("a.login.emailFirst") });
    setBusy(true);
    try {
      await sendMagicLink(email.trim(), `${window.location.origin}${BASE_PATH}/admin/`);
      setMsg({ tone: "ok", text: t("a.login.checkInbox") });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : t("a.login.linkFailed") });
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    if (!email.trim()) return setMsg({ tone: "err", text: t("a.login.emailFirst") });
    setBusy(true);
    try {
      await sendPasswordReset(email.trim(), `${window.location.origin}${BASE_PATH}/admin/reset/`);
      // the same answer whether or not such an account exists
      setMsg({ tone: "ok", text: t("a.login.resetSent") });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : t("a.login.linkFailed") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.loginPage}>
      <form className={s.loginCard} onSubmit={onSubmit}>
        <p className={s.brandMark}>TYN <span>×</span> PROATHLETIC <small>{t("a.admin")}</small></p>
        <LangSwitch styles={s} />
        <h1 className={s.h2}>{t("a.login.title")}</h1>
        {!isSupabaseConfigured ? (
          <p className={s.errorBox}>{t("a.login.noSupabase")}</p>
        ) : (
          <>
            <label className={s.field}><span className={s.fieldLabel}>{t("form.email")}</span><input className={s.input} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className={s.field}><span className={s.fieldLabel}>{t("a.login.password")}</span><input className={s.input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            <button type="submit" className={s.btn} disabled={busy}>{busy ? t("a.login.signingIn") : t("a.login.title")}</button>
            <button type="button" className={s.btnGhost} onClick={magic} disabled={busy}>{t("a.login.magic")}</button>
            <button type="button" className={s.btnLink} onClick={forgot} disabled={busy}>{t("a.login.forgot")}</button>
            {msg && <p className={msg.tone === "ok" ? s.okText : s.errText} role="status">{msg.text}</p>}
            <p className={s.muted}>{t("a.login.note")}</p>
          </>
        )}
        <Link href="/" className={s.btnLink}>← {t("common.backToStore")}</Link>
      </form>
    </div>
  );
}
