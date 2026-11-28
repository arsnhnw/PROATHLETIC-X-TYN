"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { currentAdmin, sendMagicLink, signIn } from "@/lib/admin/api";
import { BASE_PATH, isSupabaseConfigured } from "@/lib/config";
import s from "@/styles/admin/admin.module.css";

/** Sign-in only. There is intentionally no sign-up: admins are granted in SQL. */
export function AdminLogin() {
  const router = useRouter();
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
      if (!a?.isAdmin) setMsg({ tone: "err", text: "This account has no admin access." });
      else router.replace("/admin/");
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Sign-in failed" });
    } finally {
      setBusy(false);
    }
  }
  async function magic() {
    if (!email.trim()) return setMsg({ tone: "err", text: "Enter your email first." });
    setBusy(true);
    try {
      await sendMagicLink(email.trim(), `${window.location.origin}${BASE_PATH}/admin/`);
      setMsg({ tone: "ok", text: "Check your inbox for a sign-in link." });
    } catch (err) {
      setMsg({ tone: "err", text: err instanceof Error ? err.message : "Could not send link" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.loginPage}>
      <form className={s.loginCard} onSubmit={onSubmit}>
        <p className={s.brandMark}>TYN <span>×</span> PA <small>Admin</small></p>
        <h1 className={s.h2}>Sign in</h1>
        {!isSupabaseConfigured ? (
          <p className={s.errorBox}>Supabase is not configured for this build, so the admin is unavailable. See README → “Connect Supabase”.</p>
        ) : (
          <>
            <label className={s.field}><span className={s.fieldLabel}>Email</span><input className={s.input} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className={s.field}><span className={s.fieldLabel}>Password</span><input className={s.input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            <button type="submit" className={s.btn} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
            <button type="button" className={s.btnGhost} onClick={magic} disabled={busy}>Email me a sign-in link</button>
            {msg && <p className={msg.tone === "ok" ? s.okText : s.errText} role="status">{msg.text}</p>}
            <p className={s.muted}>Access is limited to store owners. Accounts are created by the owner in Supabase.</p>
          </>
        )}
        <Link href="/" className={s.btnLink}>← Back to store</Link>
      </form>
    </div>
  );
}
