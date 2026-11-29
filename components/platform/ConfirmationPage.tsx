"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Img } from "@/components/shared/Img";
import { getOrderSummary, type OrderSummary } from "@/lib/checkout";
import { formatDate, formatMoney } from "@/lib/format";
import { intlLocale, useI18n } from "@/lib/i18n";
import { orderWhatsAppLink } from "@/lib/whatsapp";
import { useStoreSettings } from "./useShipping";
import { WhatsAppIcon } from "./WhatsAppIcon";
import s from "@/styles/shared/commerce.module.css";

export function ConfirmationPage() {
  const { t, lang } = useI18n();
  const [state, setState] = useState<{ status: "loading" | "ready" | "missing" | "error"; order?: OrderSummary; error?: string; cancelled?: boolean; viaWa?: boolean }>({ status: "loading" });
  const store = useStoreSettings();
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const no = sp.get("order");
    const email = sp.get("email");
    if (!no || !email) return setState({ status: "missing" });
    getOrderSummary(no, email)
      .then((order) =>
        setState(order ? { status: "ready", order, cancelled: sp.get("cancelled") === "1", viaWa: sp.get("wa") === "1" || order.payment_method === "whatsapp" } : { status: "missing" }),
      )
      .catch((e: unknown) => setState({ status: "error", error: e instanceof Error ? e.message : "Error" }));
  }, []);

  // WhatsApp message built from the order exactly as the database saved it.
  const wa = useMemo(
    () => (state.order && state.viaWa && store.ready ? orderWhatsAppLink(state.order, store.settings, lang) : null),
    [state.order, state.viaWa, store.ready, store.settings, lang],
  );
  // Open WhatsApp automatically once per order (returning to this page doesn't re-open it).
  const [redirecting, setRedirecting] = useState(false);
  const opened = useRef(false);
  const latestUrl = useRef<string | null>(null);
  latestUrl.current = wa?.url ?? null;
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!wa || !state.order || opened.current) return;
    opened.current = true;
    const key = `tp-wa-opened:${state.order.order_number}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* storage unavailable: still open once for this page view */
    }
    setRedirecting(true);
    // Short pause so the customer sees the order was saved before leaving the page.
    timer.current = window.setTimeout(() => latestUrl.current && window.location.assign(latestUrl.current), 900);
  }, [wa, state.order]);
  const [copied, setCopied] = useState(false);
  async function copyMessage() {
    if (!wa) return;
    try {
      await navigator.clipboard.writeText(wa.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the message is still visible below */
    }
  }

  if (state.status === "loading") return <p className={s.muted} aria-busy="true">{t("common.loading")}</p>;
  if (state.status !== "ready" || !state.order)
    return (
      <div className={s.emptyState}>
        <h1>{t(state.status === "error" ? "conf.loadError" : "conf.notFound")}</h1>
        <p>{state.error ?? t("conf.notFoundText")}</p>
        <Link href="/" className={s.primary}>{t("common.backToStore")}</Link>
      </div>
    );
  const o = state.order;
  const method =
    state.viaWa ? t("wa.method") : o.payment_method === "cash_on_delivery" ? t("co.cod") : o.payment_method === "bank_transfer" ? t("conf.bank") : t("co.card");
  return (
    <div className={s.confirm}>
      <p className={s.eyebrow}>{t("conf.order", { n: o.order_number })}</p>
      <h1 className={s.h1}>
        {state.cancelled ? t("conf.cancelled") : state.viaWa ? t("wa.conf.title", { name: o.customer_name.split(" ")[0] }) : t("conf.thanks", { name: o.customer_name.split(" ")[0] })}
      </h1>
      <p className={s.lead}>
        {state.cancelled ? t("conf.cancelledText") : state.viaWa ? (wa ? t(redirecting ? "wa.conf.text" : "wa.conf.textManual", { n: o.order_number }) : t("wa.conf.noNumber", { n: o.order_number })) : t("conf.received", { email: o.email })}
      </p>
      {state.viaWa && wa && (
        <div className={s.waPanel}>
          <a href={wa.url} className={`${s.primary} ${s.waBtn}`} rel="noopener">
            <WhatsAppIcon className={s.waBtnIcon} />
            {redirecting ? t("wa.conf.opening") : t("wa.conf.open")}
          </a>
          <button type="button" className={s.linkBtn} onClick={copyMessage}>{copied ? t("wa.conf.copied") : t("wa.conf.copy")}</button>
          <details className={s.waPreview}>
            <summary>{t("wa.conf.preview")}</summary>
            <pre>{wa.text}</pre>
          </details>
        </div>
      )}
      <div className={s.statusRow}>
        <div><span>{t("conf.status")}</span><b>{t(`status.${o.status}`)}</b></div>
        <div><span>{t("co.payment")}</span><b>{t(`pay.${o.payment_status}`)}</b><small>{t(`pay.${o.payment_status}.text`)}</small></div>
        <div><span>{t("conf.method")}</span><b>{method}</b></div>
        <div><span>{t("conf.placed")}</span><b>{formatDate(o.created_at, intlLocale(lang))}</b></div>
      </div>
      {o.tracking_number && <p className={s.tracking}>{t("conf.tracking")}: <b>{o.tracking_number}</b> {o.tracking_url && <a href={o.tracking_url} target="_blank" rel="noreferrer">{t("conf.track")} →</a>}</p>}
      <div className={s.twoCol}>
        <ul className={s.miniList}>
          {o.items.map((i, k) => (
            <li key={k}>
              <span className={s.miniImg}><Img src={i.image_url} alt="" /><b>{i.quantity}</b></span>
              <span><strong>{i.product_name}</strong><small>{i.brand === "tyn" ? "TYN" : "PROATHLETIC"} · {i.color} · {i.size}</small></span>
              <span>{formatMoney(Number(i.line_total), o.currency)}</span>
            </li>
          ))}
        </ul>
        <aside className={s.summary}>
          <dl>
            <div><dt>{t("cart.subtotal")}</dt><dd>{formatMoney(Number(o.subtotal), o.currency)}</dd></div>
            <div><dt>{t("co.delivery")}</dt><dd>{Number(o.shipping_total) === 0 ? t("common.free") : formatMoney(Number(o.shipping_total), o.currency)}</dd></div>
            <div className={s.total}><dt>{t("cart.total")}</dt><dd>{formatMoney(Number(o.total), o.currency)}</dd></div>
          </dl>
          <p className={s.small}>{t("conf.deliveringTo")}: {o.shipping_address.full_name}, {o.shipping_address.line1}, {t(`city.${o.shipping_address.city}`)}</p>
        </aside>
      </div>
      <div className={s.brandBtns}>
        <Link href="/tyn/" className={s.btnTyn}>{t("conf.continue", { brand: "TYN" })}</Link>
        <Link href="/proathletic/" className={s.btnPa}>{t("conf.continue", { brand: "PROATHLETIC" })}</Link>
      </div>
    </div>
  );
}
