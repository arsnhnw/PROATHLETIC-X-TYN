"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { uploadImage, validateImage } from "@/lib/admin/api";
import type { Brand } from "@/lib/types";
import s from "@/styles/admin/admin.module.css";

// ------------------------------------------------------------- toasts
type Toast = { id: number; tone: "ok" | "err" | "info"; text: string };
const ToastCtx = createContext<(tone: Toast["tone"], text: string) => void>(() => undefined);
const ConfirmCtx = createContext<(opts: { title: string; body?: string; confirm?: string; danger?: boolean }) => Promise<boolean>>(async () => false);

export function AdminProviders({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<{ title: string; body?: string; confirm?: string; danger?: boolean } | null>(null);
  const resolver = useRef<(v: boolean) => void>(undefined);

  const toast = useCallback((tone: Toast["tone"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "err" ? 7000 : 3500);
  }, []);
  const confirm = useCallback((opts: { title: string; body?: string; confirm?: string; danger?: boolean }) => {
    setDialog(opts);
    return new Promise<boolean>((res) => (resolver.current = res));
  }, []);
  const close = (v: boolean) => {
    resolver.current?.(v);
    setDialog(null);
  };

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div className={s.toasts} aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={cx(s.toast, s[`toast_${t.tone}`])}>{t.text}</div>)}
        </div>
        {dialog && (
          <div className={s.dialogRoot} role="alertdialog" aria-modal="true" aria-labelledby="dlg-title">
            <div className={s.dialogOverlay} onClick={() => close(false)} />
            <div className={s.dialog}>
              <h2 id="dlg-title">{dialog.title}</h2>
              {dialog.body && <p>{dialog.body}</p>}
              <div className={s.dialogActions}>
                <button type="button" className={s.btnGhost} onClick={() => close(false)} autoFocus>Cancel</button>
                <button type="button" className={dialog.danger ? s.btnDanger : s.btn} onClick={() => close(true)}>{dialog.confirm ?? "Confirm"}</button>
              </div>
            </div>
          </div>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);

// ------------------------------------------------------------- brand filter
const BrandCtx = createContext<{ brand: Brand | "all"; setBrand: (b: Brand | "all") => void }>({ brand: "all", setBrand: () => undefined });
export function BrandFilterProvider({ children }: { children: ReactNode }) {
  const [brand, setBrandState] = useState<Brand | "all">(() => {
    if (typeof window === "undefined") return "all";
    try {
      return (localStorage.getItem("tp-admin-brand") as Brand | "all") || "all";
    } catch {
      return "all";
    }
  });
  const setBrand = (b: Brand | "all") => {
    setBrandState(b);
    try {
      localStorage.setItem("tp-admin-brand", b);
    } catch {
      /* ignore */
    }
  };
  return <BrandCtx.Provider value={{ brand, setBrand }}>{children}</BrandCtx.Provider>;
}
export const useBrandFilter = () => useContext(BrandCtx);

// ------------------------------------------------------------- primitives
export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className={s.pageHead}>
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className={s.pageActions}>{children}</div>}
    </header>
  );
}

export function BrandBadge({ brand }: { brand: Brand | string | null }) {
  if (!brand) return <span className={s.badge}>All</span>;
  return <span className={cx(s.badge, brand === "tyn" ? s.badgeTyn : s.badgePa)}>{brand === "tyn" ? "TYN" : "PA"}</span>;
}

export function StatusBadge({ value }: { value: string }) {
  return <span className={cx(s.status, s[`st_${value}`])}>{value}</span>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <div className={s.loading} aria-busy="true"><span className={s.spinner} />{label}</div>;
}

export function ErrorBox({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <div className={s.errorBox} role="alert">
      <b>Something went wrong.</b> {error}
      {retry && <button type="button" className={s.btnGhost} onClick={retry}>Retry</button>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className={s.empty}><p>{title}</p>{children}</div>;
}

export function Field({ label, hint, error, children, wide }: { label: string; hint?: string; error?: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={cx(s.field, wide && s.fieldWide)}>
      <span className={s.fieldLabel}>{label}</span>
      {children}
      {hint && !error && <span className={s.hint}>{hint}</span>}
      {error && <span className={s.fieldError}>{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className={s.toggle}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden />
      {label}
    </label>
  );
}

/** Single image field with preview, validation and upload to Supabase Storage. */
export function ImageInput({ url, onChange, folder, label = "Image", aspect = "16 / 9" }: { url: string | null; onChange: (v: { url: string | null; path: string | null }) => void; folder: string; label?: string; aspect?: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  async function onFile(f: File | undefined) {
    if (!f) return;
    const problem = validateImage(f);
    if (problem) return toast("err", problem);
    setPreview(URL.createObjectURL(f));
    setBusy(true);
    try {
      const r = await uploadImage(f, folder);
      onChange({ url: r.url, path: r.path });
      toast("ok", "Image uploaded");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      setPreview(null);
    }
  }
  const shown = preview ?? url;
  return (
    <div className={s.imageInput}>
      <span className={s.fieldLabel}>{label}</span>
      <div className={s.imageBox} style={{ aspectRatio: aspect }}>
        {shown ? <Img src={shown} alt="" /> : <span className={s.hint}>No image</span>}
        {busy && <span className={s.imageBusy}>Uploading…</span>}
      </div>
      <div className={s.row}>
        <label className={s.btnGhost}>
          {url ? "Replace" : "Upload"}
          <input type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {url && <button type="button" className={s.btnLink} onClick={() => onChange({ url: null, path: null })}>Remove</button>}
      </div>
      <input className={s.input} placeholder="…or paste an image URL" value={url ?? ""} onChange={(e) => onChange({ url: e.target.value || null, path: null })} />
    </div>
  );
}

export function money(n: number) {
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(n).replace(/ /g, " ")} ₸`;
}
