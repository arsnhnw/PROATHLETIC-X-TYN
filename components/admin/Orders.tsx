"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Img } from "@/components/shared/Img";
import { getOrder, listOrders, ORDER_STATUSES, PAYMENT_STATUSES, updateOrder } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { formatDate } from "@/lib/format";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";
import { BrandBadge, Empty, ErrorBox, Field, Loading, money, PageHeader, StatusBadge, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

type OrderRow = Order & { brands?: string[] };

export function OrdersList() {
  const { brand } = useBrandFilter();
  const orders = useAsync(listOrders, []);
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
        (!t || `${o.order_number} ${o.email} ${o.customer_name} ${o.phone ?? ""}`.toLowerCase().includes(t)),
    );
  }, [orders.data, brand, q, status, pay]);

  function exportCsv() {
    const head = ["order_number", "created_at", "customer", "email", "phone", "status", "payment_status", "payment_method", "total", "city"];
    const lines = rows.map((o) => [o.order_number, o.created_at, o.customer_name, o.email, o.phone ?? "", o.status, o.payment_status, o.payment_method, o.total, o.shipping_address?.city ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <>
      <PageHeader title="Orders" sub={`${rows.length} orders`}>
        <button type="button" className={s.btnGhost} onClick={exportCsv} disabled={!rows.length}>Export CSV</button>
        <button type="button" className={s.btnGhost} onClick={orders.reload}>Refresh</button>
      </PageHeader>
      <div className={s.filters}>
        <input className={s.input} type="search" placeholder="Order #, name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
        <select className={s.select} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="all">All statuses</option>{ORDER_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
        <select className={s.select} value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Payment"><option value="all">All payments</option>{PAYMENT_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      {orders.error ? <ErrorBox error={orders.error} retry={orders.reload} /> : orders.loading ? <Loading /> : rows.length === 0 ? <Empty title="No orders match." /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Brands</th><th>Items</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders/view/?id=${o.id}`} className={s.strong}>{o.order_number}</Link></td>
                  <td><small>{formatDate(o.created_at)}</small></td>
                  <td>{o.customer_name}<br /><small className={s.muted}>{o.email}</small></td>
                  <td>{(o.brands ?? []).map((b) => <BrandBadge key={b} brand={b} />)}</td>
                  <td className={s.num}>{(o.order_items ?? []).reduce((n, i) => n + i.quantity, 0)}</td>
                  <td><StatusBadge value={o.status} /></td>
                  <td><StatusBadge value={o.payment_status} /><br /><small className={s.muted}>{o.payment_method.replace(/_/g, " ")}</small></td>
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
  const confirm = useConfirm();
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(new URLSearchParams(window.location.search).get("id")), []);
  const order = useAsync(() => (id ? getOrder(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState<Partial<Order>>({});
  useEffect(() => {
    if (order.data) setForm({ status: order.data.status, payment_status: order.data.payment_status, tracking_number: order.data.tracking_number, tracking_carrier: order.data.tracking_carrier, tracking_url: order.data.tracking_url, admin_notes: order.data.admin_notes });
  }, [order.data]);
  const [saving, setSaving] = useState(false);

  if (!id) return order.loading ? <Loading /> : <ErrorBox error="Missing order id." />;
  if (order.error) return <ErrorBox error={order.error} retry={order.reload} />;
  if (order.loading) return <Loading />;
  const o = order.data;
  if (!o) return <ErrorBox error="Order not found." />;

  async function save() {
    if (!o) return;
    if (form.status === "cancelled" && o.status !== "cancelled" && !(await confirm({ title: "Cancel this order?", body: "Reserved stock is returned to inventory. Refund any payment separately with your payment provider.", confirm: "Cancel order", danger: true }))) return;
    if (form.tracking_url && !/^https?:\/\//.test(form.tracking_url)) return toast("err", "Tracking URL must start with http(s)://");
    setSaving(true);
    try {
      await updateOrder(o.id, {
        status: form.status as OrderStatus,
        payment_status: form.payment_status as PaymentStatus,
        tracking_number: form.tracking_number || null,
        tracking_carrier: form.tracking_carrier || null,
        tracking_url: form.tracking_url || null,
        admin_notes: form.admin_notes || null,
      });
      toast("ok", "Order updated");
      order.reload();
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  const a = o.shipping_address;
  return (
    <>
      <PageHeader title={`Order ${o.order_number}`} sub={`Placed ${formatDate(o.created_at)} · updated ${formatDate(o.updated_at)}`}>
        <Link href="/admin/orders/" className={s.btnGhost}>All orders</Link>
        <button type="button" className={s.btnGhost} onClick={() => window.print()}>Print</button>
      </PageHeader>
      <div className={s.editor}>
        <div className={s.editorMain}>
          <section className={s.card}>
            <h2 className={s.h3}>Items</h2>
            <table className={s.table}>
              <thead><tr><th /><th>Product</th><th>SKU</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead>
              <tbody>
                {(o.order_items ?? []).map((i) => (
                  <tr key={i.id}>
                    <td><Img src={i.image_url} alt="" className={s.thumb} /></td>
                    <td><BrandBadge brand={i.brand} /> {i.product_name}<br /><small className={s.muted}>{i.color} / {i.size}</small></td>
                    <td><code className={s.code}>{i.sku}</code></td>
                    <td className={s.num}>{i.quantity}</td>
                    <td className={s.num}>{money(Number(i.unit_price))}</td>
                    <td className={s.num}>{money(Number(i.line_total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className={s.totals}>
              <div><dt>Subtotal</dt><dd>{money(Number(o.subtotal))}</dd></div>
              <div><dt>Shipping</dt><dd>{money(Number(o.shipping_total))}</dd></div>
              <div><dt>Total</dt><dd><b>{money(Number(o.total))}</b></dd></div>
            </dl>
          </section>
          <section className={s.card}>
            <h2 className={s.h3}>Customer</h2>
            <div className={s.grid2plain}>
              <div><p className={s.label}>Contact</p><p>{o.customer_name}<br /><a href={`mailto:${o.email}`}>{o.email}</a><br /><a href={`tel:${o.phone}`}>{o.phone}</a></p></div>
              <div><p className={s.label}>Delivery address</p><p>{a.full_name}<br />{a.line1}{a.line2 && <><br />{a.line2}</>}<br />{a.city}{a.postal_code ? `, ${a.postal_code}` : ""}<br />{a.country}</p></div>
            </div>
            {o.notes && <><p className={s.label}>Customer note</p><p>{o.notes}</p></>}
          </section>
        </div>
        <aside className={s.editorSide}>
          <section className={s.card}>
            <h2 className={s.h3}>Fulfilment</h2>
            <Field label="Order status"><select className={s.select} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as OrderStatus })}>{ORDER_STATUSES.map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Payment status" hint={`Method: ${o.payment_method.replace(/_/g, " ")}${o.payment_reference ? ` · ref ${o.payment_reference}` : ""}`}>
              <select className={s.select} value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value as PaymentStatus })}>{PAYMENT_STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
            </Field>
            <Field label="Carrier"><input className={s.input} value={form.tracking_carrier ?? ""} onChange={(e) => setForm({ ...form, tracking_carrier: e.target.value })} placeholder="Kazpost, CDEK…" /></Field>
            <Field label="Tracking number"><input className={s.input} value={form.tracking_number ?? ""} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} /></Field>
            <Field label="Tracking URL"><input className={s.input} value={form.tracking_url ?? ""} onChange={(e) => setForm({ ...form, tracking_url: e.target.value })} placeholder="https://" /></Field>
            <Field label="Internal notes"><textarea className={s.textarea} rows={3} value={form.admin_notes ?? ""} onChange={(e) => setForm({ ...form, admin_notes: e.target.value })} /></Field>
            <button type="button" className={s.btn} onClick={save} disabled={saving}>{saving ? "Saving…" : "Update order"}</button>
            {o.payment_method === "card" && <p className={s.muted} style={{ marginTop: 10 }}>Card payments are set to “paid” automatically by the verified payment webhook. Change manually only after checking your provider dashboard.</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
