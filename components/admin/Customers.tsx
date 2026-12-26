"use client";

import { useMemo, useState } from "react";
import { deleteSubscriber, listCustomers, listMessages, listSubscribers, markMessage } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { formatDate } from "@/lib/format";
import { intlLocale, useI18n } from "@/lib/i18n";
import { BrandBadge, Empty, ErrorBox, Loading, money, PageHeader, useBrandFilter, useConfirm, useToast } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function CustomersAdmin() {
  const [tab, setTab] = useState<"customers" | "subscribers" | "messages">("customers");
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("a.nav.customers")} sub={t("a.cust.sub")} />
      <div className={s.segmented} style={{ marginBottom: 20 }}>
        {(["customers", "subscribers", "messages"] as const).map((x) => <button key={x} type="button" aria-pressed={tab === x} className={tab === x ? s.segOn : ""} onClick={() => setTab(x)}>{t(`a.cust.${x}`)}</button>)}
      </div>
      {tab === "customers" ? <Buyers /> : tab === "subscribers" ? <Subscribers /> : <Messages />}
    </>
  );
}

function Buyers() {
  const rows = useAsync(listCustomers, []);
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const list = useMemo(() => (rows.data ?? []).filter((c) => `${c.email ?? ""} ${c.name} ${c.phone ?? ""}`.toLowerCase().includes(q.toLowerCase())), [rows.data, q]);
  if (rows.error) return <ErrorBox error={rows.error} retry={rows.reload} />;
  if (rows.loading) return <Loading />;
  return (
    <>
      <div className={s.filters}><input className={s.input} type="search" placeholder={t("a.cust.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("search.title")} /></div>
      {list.length === 0 ? <Empty title={t("a.cust.none")} /> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t("a.ord.customer")}</th><th>{t("form.phone")}</th><th>{t("a.nav.orders")}</th><th>{t("a.cust.spent")}</th><th>{t("a.cust.last")}</th><th>{t("a.cust.newsletter")}</th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.email ?? c.phone ?? c.last_order}>
                  <td><b>{c.name || t("a.ord.noName")}</b>{c.email && <><br /><a href={`mailto:${c.email}`} className={s.muted}>{c.email}</a></>}</td>
                  <td>{c.phone}</td>
                  <td className={s.num}>{c.orders}</td>
                  <td className={s.num}>{money(Number(c.spent))}</td>
                  <td><small>{formatDate(c.last_order, intlLocale(lang))}</small></td>
                  <td>{c.is_subscriber ? t("a.yes") : "—"}</td>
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
  const { t, lang } = useI18n();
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
  return list.length === 0 ? <Empty title={t("a.cust.noSubs")} /> : (
    <>
      <button type="button" className={s.btnGhost} onClick={exportCsv} style={{ marginBottom: 12 }}>{t("a.exportCsv")} ({list.length})</button>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Email</th><th>{t("a.col.brand")}</th><th>{t("a.cust.since")}</th><th /></tr></thead>
          <tbody>
            {list.map((x) => (
              <tr key={x.id}>
                <td>{x.email}</td><td><BrandBadge brand={x.brand} /></td><td><small>{formatDate(x.created_at, intlLocale(lang))}</small></td>
                <td><button type="button" className={s.btnLinkDanger} onClick={async () => {
                  if (!(await confirm({ title: t("a.cust.removeTitle", { email: x.email }), confirm: t("common.remove"), danger: true }))) return;
                  try { await deleteSubscriber(x.id); toast("ok", t("a.savedShort")); rows.reload(); } catch (e) { toast("err", e instanceof Error ? e.message : t("a.deleteFailed")); }
                }}>{t("common.remove")}</button></td>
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
  const { t, lang } = useI18n();
  const toast = useToast();
  const rows = useAsync(listMessages, []);
  const list = (rows.data ?? []).filter((m) => brand === "all" || m.brand === brand);
  if (rows.error) return <ErrorBox error={rows.error} retry={rows.reload} />;
  if (rows.loading) return <Loading />;
  if (!list.length) return <Empty title={t("a.cust.noMsgs")} />;
  return (
    <ul className={s.messages}>
      {list.map((m) => (
        <li key={m.id} className={m.is_read ? s.rowMuted : ""}>
          <div className={s.cardHead}>
            <div><BrandBadge brand={m.brand} /> <b>{m.name}</b> · <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject ?? "your message")}`}>{m.email}</a></div>
            <small className={s.muted}>{formatDate(m.created_at, intlLocale(lang))}</small>
          </div>
          {m.subject && <p className={s.label}>{m.subject}</p>}
          <p className={s.pre}>{m.message}</p>
          <button type="button" className={s.btnLink} onClick={async () => { try { await markMessage(m.id, !m.is_read); rows.reload(); } catch (e) { toast("err", e instanceof Error ? e.message : t("a.updateFailed")); } }}>
            {m.is_read ? t("a.cust.markUnread") : t("a.cust.markRead")}
          </button>
        </li>
      ))}
    </ul>
  );
}
