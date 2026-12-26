"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { getOrder, listOrders, ORDER_STATUSES, PAYMENT_STATUSES, updateOrder } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { formatDate } from "@/lib/format";
import { colourLabel, intlLocale, useI18n } from "@/lib/i18n";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, Loading, money, PageHeader, StatusBadge, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

type OrderRow = Order & { brands?: string[] };

export function OrdersList() {
  const { brand } = useBrandFilter();
  const { t, lang } = useI18n();
  const [requests, setRequests] = useState(false);
  useEffect(() => setRequests(new URLSearchParams(window.location.search).get("view") === "requests"), []);
  const orders = useAsync(() => listOrders(requests), [requests]);
  function show(next: boolean) {
    setRequests(next);
    setStatus("all");
    setPay("all");
    window.history.replaceState(null, "", next ? "?view=requests" : window.location.pathname);
  }
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [pay, setPay] = useState("all");
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ((orders.data ?? []) as OrderRow[]).filter(
      (o) =>
        (brand === "all" || o.brands?.includes(brand)) &&
        (status === "all" || o.status === status) &&
        (pay === "all" || o.payment_status === pay) &&
        (!t || `${o.order_number} ${o.email ?? ""} ${o.customer_name} ${o.phone ?? ""}`.toLowerCase().includes(t)),
    );
  }, [orders.data, brand, q, status, pay]);

  function exportCsv() {
    const head = ["order_number", "created_at", "customer", "email", "phone", "status", "payment_status", "payment_method", "total", "city"];
    const lines = rows.map((o) => [o.order_number, o.created_at, o.customer_name, o.email ?? "", o.phone ?? "", o.status, o.payment_status, o.payment_method, o.total, o.shipping_address?.city ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${requests ? "requests" : "orders"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <PageHeader title={t("a.nav.orders")} sub={t(requests ? "a.req.count" : "a.ord.count", { n: rows.length })}>
        <button type="button" className={s.btnGhost} onClick={exportCsv} disabled={!rows.length}>{t("a.exportCsv")}</button>
        <button type="button" className={s.btnGhost} onClick={orders.reload}>{t("a.refresh")}</button>
      </PageHeader>
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {[false, true].map((x) => <button key={String(x)} type="button" aria-pressed={requests === x} className={requests === x ? s.segOn : ""} onClick={() => show(x)}>{t(x ? "a.req.title" : "a.nav.orders")}</button>)}
      </div>
      {requests && <p className={s.muted} style={{ marginBottom: 16 }}>{t("a.req.about")}</p>}
      <div className={s.filters}>
        <input className={s.input} type="search" placeholder={t("a.ord.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("search.title")} />
        {!requests && <><select className={s.select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t("a.status")}><option value="all">{t("a.allStatuses")}</option>{ORDER_STATUSES.map((x) => <option key={x} value={x}>{t(`status.${x}`)}</option>)}</select>
        <select className={s.select} value={pay} onChange={(e) => setPay(e.target.value)} aria-label={t("co.payment")}><option value="all">{t("a.ord.allPayments")}</option>{PAYMENT_STATUSES.map((x) => <option key={x} value={x}>{t(`pay.${x}`)}</option>)}</select></>}
      </div>
      {orders.error ? <ErrorBox error={orders.error} retry={orders.reload} /> : orders.loading ? <Loading /> : rows.length === 0 ? <Empty title={t(requests ? "a.req.none" : "a.ord.none")} /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t(requests ? "a.req.number" : "a.ord.order")}</th><th>{t("a.ord.date")}</th><th>{t("a.ord.customer")}</th><th>{t("common.brands")}</th><th>{t("a.ord.items")}</th><th>{t("a.status")}</th>{!requests && <th>{t("co.payment")}</th>}<th>{t("cart.total")}</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders/view/?id=${o.id}`} className={s.strong}>{o.order_number}</Link></td>
                  <td><small>{formatDate(o.created_at, intlLocale(lang))}</small></td>
                  <td>{o.customer_name || t("a.ord.noName")}<br /><small className={s.muted}>{o.email ?? o.phone}</small></td>
                  <td>{(o.brands ?? []).map((b) => <BrandBadge key={b} brand={b} />)}</td>
                  <td className={s.num}>{(o.order_items ?? []).reduce((n, i) => n + i.quantity, 0)}</td>
                  <td><StatusBadge value={o.status} /></td>
                  {!requests && <td><StatusBadge value={o.payment_status} kind="pay" /><br /><small className={s.muted}>{t(`a.pm.${o.payment_method}`)}</small></td>}
                  <td className={s.num}>{money(Number(o.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function OrderView() {
  const toast = useToast();
  const { t, lang } = useI18n();
  const confirm = useConfirm();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(new URLSearchParams(window.location.search).get("id")), []);
  const order = useAsync(() => (id ? getOrder(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState<Partial<Order>>({});
  useEffect(() => {
    if (order.data) setForm({ status: order.data.status, payment_status: order.data.payment_status, tracking_number: order.data.tracking_number, tracking_carrier: order.data.tracking_carrier, tracking_url: order.data.tracking_url, admin_notes: order.data.admin_notes });
  }, [order.data]);
  const [saving, setSaving] = useState(false);

  if (!id) return order.loading ? <Loading /> : <ErrorBox error={t("conf.notFound")} />;
  if (order.error) return <ErrorBox error={order.error} retry={order.reload} />;
  if (order.loading) return <Loading />;
  const o = order.data;
  if (!o) return <ErrorBox error={t("conf.notFound")} />;

  async function save(status = form.status as OrderStatus) {
    if (!o) return;
    if (status === "cancelled" && !o.is_request && o.status !== "cancelled" && !(await confirm({ title: t("a.ord.cancelTitle"), body: t("a.ord.cancelBody"), confirm: t("a.ord.cancelBtn"), danger: true }))) return;
    if (form.tracking_url && !/^https?:\/\//.test(form.tracking_url)) return toast("err", t("a.ord.urlInvalid"));
    setSaving(true);
    try {
      await updateOrder(o.id, {
        status,
        payment_status: form.payment_status as PaymentStatus,
        tracking_number: form.tracking_number || null,
        tracking_carrier: form.tracking_carrier || null,
        tracking_url: form.tracking_url || null,
        admin_notes: form.admin_notes || null,
      });
      toast("ok", t("a.ord.updated"));
      order.reload();
    } catch (e) {
      const short = e instanceof Error && e.message.match(/^Not enough stock: (.+) — (\d+) left, (\d+) needed/);
      toast("err", short ? t("a.ord.noStock", { name: short[1], left: short[2], need: short[3] }) : e instanceof Error ? e.message : t("a.updateFailed"));
    } finally {
      setSaving(false);
    }
  }

  const a = o.shipping_address;
  return (
    <>
      <PageHeader title={t(o.is_request ? "a.req.one" : "conf.order", { n: o.order_number })} sub={`${t("conf.placed")} ${formatDate(o.created_at, intlLocale(lang))} · ${t("a.ord.updatedAt")} ${formatDate(o.updated_at, intlLocale(lang))}`}>
        <Link href={o.is_request ? "/admin/orders/?view=requests" : "/admin/orders/"} className={s.btnGhost}>{t(o.is_request ? "a.req.title" : "a.dash.allOrders")}</Link>
        <button type="button" className={s.btnGhost} onClick={() => window.print()}>{t("a.print")}</button>
      </PageHeader>
      <div className={s.editor}>
        <div className={s.editorMain}>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ord.items")}</h2>
            <table className={s.table}>
              <thead><tr><th /><th>{t("a.col.product")}</th><th>SKU</th><th>{t("a.ord.qty")}</th><th>{t("a.ord.unit")}</th><th>{t("cart.total")}</th></tr></thead>
              <tbody>
                {(o.order_items ?? []).map((i) => (
                  <tr key={i.id}>
                    <td><Img src={i.image_url} alt="" className={s.thumb} /></td>
                    <td><BrandBadge brand={i.brand} /> {i.product_name}<br /><small className={s.muted}>{i.color ? colourLabel(lang, i.color) : ""} / {i.size}</small></td>
                    <td><code className={s.code}>{i.sku}</code></td>
                    <td className={s.num}>{i.quantity}</td>
                    <td className={s.num}>{money(Number(i.unit_price))}</td>
                    <td className={s.num}>{money(Number(i.line_total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className={s.totals}>
              <div><dt>{t("cart.subtotal")}</dt><dd>{money(Number(o.subtotal))}</dd></div>
              <div><dt>{t("co.delivery")}</dt><dd>{Number(o.shipping_total) === 0 ? t("co.byAgreement") : money(Number(o.shipping_total))}</dd></div>
              <div><dt>{t("cart.total")}</dt><dd><b>{money(Number(o.total))}</b></dd></div>
            </dl>
          </section>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ord.customer")}</h2>
            <div className={s.grid2plain}>
              <div><p className={s.label}>{t("co.contact")}</p><p>{o.customer_name || t("a.ord.noName")}{o.email && <><br /><a href={`mailto:${o.email}`}>{o.email}</a></>}{o.phone && <><br /><a href={`tel:${o.phone}`}>{o.phone}</a></>}</p></div>
              <div><p className={s.label}>{t("co.address")}</p>{!a.line1 ? <p>{t("a.ord.inChat")}</p> : <p>{a.full_name}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{t(`city.${a.city}`).startsWith("city.") ? a.city : t(`city.${a.city}`)}{a.postal_code ? `, ${a.postal_code}` : ""}<br />{a.country}</p>}</div>
            </div>
            {o.notes && <><p className={s.label}>{t("a.ord.note")}</p><p>{o.notes}</p></>}
          </section>
        </div>
        <aside className={s.editorSide}>
          <section className={s.card}>
            <h2 className={s.h3}>{t("a.ord.fulfilment")}</h2>
            {o.is_request ? (
              <>
                <p className={s.muted}>{t("a.ord.waHint")}</p>
                <button type="button" className={s.btn} style={{ margin: "14px 0 10px" }} onClick={() => save("confirmed")} disabled={saving}>{t("a.req.confirm")}</button>
                {o.status === "pending" && <button type="button" className={s.btnGhost} onClick={() => save("cancelled")} disabled={saving}>{t("a.req.decline")}</button>}
              </>
            ) : (
              <>
            <Field label={t("conf.status")}><select className={s.select} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}>{ORDER_STATUSES.map((x) => <option key={x} value={x}>{t(`status.${x}`)}</option>)}</select></Field>
            <Field label={t("a.ord.payStatus")} hint={`${t("conf.method")}: ${t(`a.pm.${o.payment_method}`)}${o.payment_reference ? ` · ref ${o.payment_reference}` : ""}`}>
              <select className={s.select} value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value as PaymentStatus })}>{PAYMENT_STATUSES.map((x) => <option key={x} value={x}>{t(`pay.${x}`)}</option>)}</select>
            </Field>
            <Field label={t("a.ord.carrier")}><input className={s.input} value={form.tracking_carrier ?? ""} onChange={(e) => setForm({ ...form, tracking_carrier: e.target.value })} placeholder="Kazpost, CDEK…" /></Field>
            <Field label={t("conf.tracking")}><input className={s.input} value={form.tracking_number ?? ""} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} /></Field>
            <Field label={t("a.ord.trackUrl")}><input className={s.input} value={form.tracking_url ?? ""} onChange={(e) => setForm({ ...form, tracking_url: e.target.value })} placeholder="https://" /></Field>
            <Field label={t("a.ord.internal")}><textarea className={s.textarea} rows={3} value={form.admin_notes ?? ""} onChange={(e) => setForm({ ...form, admin_notes: e.target.value })} /></Field>
            <button type="button" className={s.btn} onClick={() => save()} disabled={saving}>{saving ? t("a.saving") : t("a.ord.update")}</button>
            {o.payment_method === "card" && <p className={s.muted} style={{ marginTop: 10 }}>{t("a.ord.cardNote")}</p>}
              </>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
