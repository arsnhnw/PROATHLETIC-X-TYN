"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/shared/types";
import { toggle, type StoreState } from "@/lib/catalog-logic";
import { formatMoney } from "@/lib/format";
import { useEscape, useLockBody } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import s from "@/styles/store/filters.module.css";

export interface CategoryOption {
  slug: string;
  name: string;
}

interface Props {
  state: StoreState;
  set: (patch: Partial<StoreState>) => void;
  categories: CategoryOption[];
  sizes: string[];
  prices: number[];
  showBrand: boolean;
  count: number;
  active: number;
  clear: () => void;
}

/** Category, size, price, brand: small drop-downs on a computer, one bottom sheet on a phone. */
export function StoreFilters({ state: f, set, categories, sizes, prices, showBrand, count, active, clear }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => { setOpen(null); setSheet(false); }, []);
  useEscape(close, !!open || sheet);
  useLockBody(sheet);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const groups: { key: string; label: string; on: number; body: ReactNode }[] = [
    {
      key: "category", label: t("filter.category"), on: f.categories.length,
      body: categories.map((c) => (
        <label key={c.slug} className={s.opt}><input type="checkbox" checked={f.categories.includes(c.slug)} onChange={() => set({ categories: toggle(f.categories, c.slug) })} /> {c.name}</label>
      )),
    },
    {
      key: "size", label: t("filter.size"), on: f.sizes.length,
      body: <div className={s.sizes}>{sizes.map((z) => <button key={z} type="button" aria-pressed={f.sizes.includes(z)} onClick={() => set({ sizes: toggle(f.sizes, z) })}>{z}</button>)}</div>,
    },
    {
      key: "price", label: t("filter.price"), on: f.maxPrice != null ? 1 : 0,
      body: [null, ...prices].map((p) => (
        <label key={p ?? 0} className={s.opt}><input type="radio" checked={f.maxPrice === p} onChange={() => set({ maxPrice: p })} /> {p == null ? t("filter.anyPrice") : t("filter.upTo", { amount: formatMoney(p) })}</label>
      )),
    },
    ...(showBrand ? [{
      key: "brand", label: t("filter.brand"), on: f.brand ? 1 : 0,
      body: ([null, "tyn", "proathletic"] as const).map((b) => (
        <label key={b ?? "all"} className={s.opt}><input type="radio" checked={f.brand === b} onChange={() => set({ brand: b })} /> {b ? b.toUpperCase() : t("common.all")}</label>
      )),
    }] : []),
  ];

  return (
    <div ref={root} className={s.root}>
      <button type="button" className={s.sheetBtn} onClick={() => setSheet(true)} aria-haspopup="dialog">
        {t("filter.button")}{active > 0 && <b>{active}</b>}
      </button>
      <div className={cx(s.shade, sheet && s.shadeOn)} onClick={close} />
      <div className={cx(s.groups, sheet && s.sheetOn)} {...(sheet ? { role: "dialog", "aria-modal": true, "aria-label": t("filter.button") } : {})}>
        <div className={s.sheetHead}>
          <p>{t("filter.button")}</p>
          <button type="button" onClick={close} aria-label={t("common.close")}>×</button>
        </div>
        <div className={s.sheetBody}>
          {groups.map((g) => (
            <div key={g.key} className={s.group}>
              <button type="button" className={s.trigger} aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? null : g.key)}>
                {g.label}{g.on > 0 && <b>{g.on}</b>}
                <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              </button>
              <fieldset className={cx(s.panel, open === g.key && s.panelOn)}>
                <legend>{g.label}</legend>
                {g.body}
              </fieldset>
            </div>
          ))}
        </div>
        <div className={s.sheetFoot}>
          <button type="button" onClick={clear} disabled={active === 0}>{t("filter.clear")}</button>
          <button type="button" className={s.apply} onClick={close}>{t("filter.show", { n: count })}</button>
        </div>
      </div>
    </div>
  );
}
