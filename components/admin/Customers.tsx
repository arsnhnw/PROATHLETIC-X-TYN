"use client";

import { useMemo, useState } from "react";
import { deleteSubscriber, listCustomers, listMessages, listSubscribers, markMessage } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { formatDate } from "@/lib/format";
import { BrandBadge, Empty, ErrorBox, Loading, money, PageHeader, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function CustomersAdmin() {
  const [tab, setTab] = useState<"customers" | "subscribers" | "messages">("customers");
  return (
    <>
      <PageHeader title="Customers" sub="Buyers (incl. guest checkouts), newsletter subscribers and contact messages." />
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["customers", "subscribers", "messages"] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} className={tab === t ? s.segOn : ""} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}
      </div>
      {tab === "customers" ? <Buyers /> : tab === "subscribers" ? <Subscribers /> : <Messages />}
    </>
  );
}

function Buyers() {
  const rows = useAsync(listCustomers, []);
  const [q, setQ] = useState("");
  const list = useMemo(() => (rows.data ?? []).filter((c) => `${c.email} ${c.name} ${c.phone ?? ""}`.toLowerCase().includes(q.toLowerCase())), [rows.data, q]);
  if (rows.error) return <ErrorBox error={rows.error} retry={rows.reload} />;
  if (rows.loading) return <Loading />;
  return (
    <>
      <div className={s.filters}><input className={s.input} type="search" placeholder="Search name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" /></div>
      {list.length === 0 ? <Empty title="No customers yet." /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Last order</th><th>Newsletter</th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.email}>
                  <td><b>{c.name}</b><br /><a href={`mailto:${c.email}`} className={s.muted}>{c.email}</a></td>
                  <td>{c.phone}</td>
                  <td className={s.num}>{c.orders}</td>
                  <td className={s.num}>{money(Number(c.spent))}</td>
                  <td><small>{formatDate(c.last_order)}</small></td>
                  <td>{c.is_subscriber ? "Yes" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Subscribers() {
  const { brand } = useBrandFilter();
  const toast = useToast();
  const confirm = useConfirm();
  const rows = useAsync(listSubscribers, []);
  const list = (rows.data ?? []).filter((x) => brand === "all" || x.brand === brand || x.brand === null);
  if (rows.error) return <ErrorBox error={rows.error} retry={rows.reload} />;
  if (rows.loading) return <Loading />;
  function exportCsv() {
    const blob = new Blob([["email,brand,created_at", ...list.map((x) => `${x.email},${x.brand ?? ""},${x.created_at}`)].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "subscribers.csv";
    a.click();
  }
  return list.length === 0 ? <Empty title="No subscribers yet." /> : (
    <>
      <button type="button" className={s.btnGhost} onClick={exportCsv} style={{ marginBottom: 12 }}>Export CSV ({list.length})</button>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Email</th><th>Brand</th><th>Since</th><th /></tr></thead>
          <tbody>
            {list.map((x) => (
              <tr key={x.id}>
                <td>{x.email}</td><td><BrandBadge brand={x.brand} /></td><td><small>{formatDate(x.created_at)}</small></td>
                <td><button type="button" className={s.btnLinkDanger} onClick={async () => {
                  if (!(await confirm({ title: `Remove ${x.email}?`, confirm: "Remove", danger: true }))) return;
                  try { await deleteSubscriber(x.id); toast("ok", "Removed"); rows.reload(); } catch (e) { toast("err", e instanceof Error ? e.message : "Failed"); }
                }}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Messages() {
  const { brand } = useBrandFilter();
  const toast = useToast();
  const rows = useAsync(listMessages, []);
  const list = (rows.data ?? []).filter((m) => brand === "all" || m.brand === brand);
  if (rows.error) return <ErrorBox error={rows.error} retry={rows.reload} />;
  if (rows.loading) return <Loading />;
  if (!list.length) return <Empty title="No messages." />;
  return (
    <ul className={s.messages}>
      {list.map((m) => (
        <li key={m.id} className={m.is_read ? s.rowMuted : ""}>
          <div className={s.cardHead}>
            <div><BrandBadge brand={m.brand} /> <b>{m.name}</b> · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject ?? "your message")}`}>{m.email}</a></div>
            <small className={s.muted}>{formatDate(m.created_at)}</small>
          </div>
          {m.subject && <p className={s.label}>{m.subject}</p>}
          <p className={s.pre}>{m.message}</p>
          <button type="button" className={s.btnLink} onClick={async () => { try { await markMessage(m.id, !m.is_read); rows.reload(); } catch (e) { toast("err", e instanceof Error ? e.message : "Failed"); } }}>
            Mark as {m.is_read ? "unread" : "read"}
          </button>
        </li>
      ))}
    </ul>
  );
}
