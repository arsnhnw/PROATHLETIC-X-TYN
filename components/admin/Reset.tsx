"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { setNewPassword } from "@/lib/admin/api";
import { isSupabaseConfigured } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase/client";
import s from "@/styles/admin/admin.module.css";

const MIN = 10;

/**
 * Second half of "Forgot password": the one-time link from the email signs the
 * person in, and only then can a new password be set (Supabase checks the session).
 */
export function AdminReset() {
  const router = useRouter();
  const { t } = useI18n();
  const [state, setState] = useState<"checking" | "form" | "expired" | "done">("checking");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return setState("expired");
    // getSession waits until the client has processed the link in the address bar
    sb.auth.getSession().then(({ data }) => setState(data.session ? "form" : "expired")).catch(() => setState("expired"));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (a.length < MIN) return setErr(t("a.reset.short", { n: MIN }));
    if (a !== b) return setErr(t("a.reset.mismatch"));
    setBusy(true);
    try {
      await setNewPassword(a);
      setState("done");
      setTimeout(() => router.replace("/admin/"), 1500);
    } catch (e2) {
      const m = e2 instanceof Error ? e2.message : "";
      setErr(/different from the old/i.test(m) ? t("a.reset.same") : m || t("a.saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.loginPage}>
      <form className={s.loginCard} onSubmit={submit}>
        <p className={s.brandMark}>TYN <span>×</span> PROATHLETIC <small>{t("a.admin")}</small></p>
        <h1 className={s.h2}>{t("a.reset.title")}</h1>
        {!isSupabaseConfigured ? <p className={s.errorBox}>{t("a.login.noSupabase")}</p>
          : state === "checking" ? <p className={s.muted}>{t("a.checking")}</p>
          : state === "expired" ? <><p>{t("a.reset.expired")}</p><Link href="/admin/login/" className={s.btn}>{t("a.reset.again")}</Link></>
          : state === "done" ? <p className={s.okText} role="status">{t("a.reset.done")}</p>
          : (
            <>
              <label className={s.field}><span className={s.fieldLabel}>{t("a.reset.new")}</span><input className={s.input} type="password" autoComplete="new-password" minLength={MIN} value={a} onChange={(e) => setA(e.target.value)} required /></label>
              <label className={s.field}><span className={s.fieldLabel}>{t("a.reset.repeat")}</span><input className={s.input} type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} required /></label>
              <button type="submit" className={s.btn} disabled={busy}>{busy ? t("a.saving") : t("a.reset.save")}</button>
              {err && <p className={s.errText} role="alert">{err}</p>}
            </>
          )}
      </form>
    </div>
  );
}
