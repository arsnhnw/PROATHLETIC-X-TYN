"use client";

import Link from "next/link";
import { useState } from "react";
import { getDashboard, listOrders, listProducts } from "@/lib/admin/api";
import { useAsync } from "@/lib/admin/useAsync";
import { formatDate } from "@/lib/format";
import { intlLocale, loc, useI18n } from "@/lib/i18n";
import { BrandBadge, ErrorBox, Loading, money, PageHeader, StatusBadge, useBrandFilter } from "./ui";
import s from "@/styles/admin/admin.module.css";

export function Dashboard() {
  const [days, setDays] = useState(30);
  const { brand } = useBrandFilter();
  const { t, lang } = useI18n();
  const stats = useAsync(() => getDashboard(days), [days]);
  const orders = useAsync(() => listOrders(), []);
  const products = useAsync(() => listProducts(), []);

  if (stats.error) return <ErrorBox error={stats.error} retry={stats.reload} />;
  if (stats.loading || !stats.data) return <Loading />;
  const d = stats.data;
  const maxRev = Math.max(1, ...d.daily.map((x) => Number(x.revenue)));
  const statusTotal = Object.values(d.status_counts).reduce((a, b) => a + Number(b), 0) || 1;
  const recent = (orders.data ?? []).filter((o) => brand === "all" || (o as unknown as { brands: string[] }).brands?.includes(brand)).slice(0, 8);
  const low = (products.data ?? [])
    .filter((p) => brand === "all" || p.brand === brand)
    .flatMap((p) => p.variants.filter((v) => v.is_active && v.stock <= 3).map((v) => ({ p, v })))
    .sort((a, b) => a.v.stock - b.v.stock)
    .slice(0, 10);

  return (
    <>
      <PageHeader title={t("a.nav.dashboard")} sub={t("a.dash.sub")}>
        <select className={s.select} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label={t("a.dash.period")}>
          <option value={7}>{t("a.dash.days", { n: 7 })}</option>
          <option value={30}>{t("a.dash.days", { n: 30 })}</option>
          <option value={90}>{t("a.dash.days", { n: 90 })}</option>
        </select>
      </PageHeader>
      <div className={s.kpis}>
        <div className={s.kpi}><span>{t("a.dash.revenue", { n: days })}</span><b>{money(Number(d.revenue_period))}</b><small>{t("a.dash.allTime")} {money(Number(d.revenue_total))} · {t("a.dash.paid")} {money(Number(d.revenue_paid))}</small></div>
        <div className={s.kpi}><span>{t("a.dash.orders", { n: days })}</span><b>{d.orders_period}</b><small>{t("a.dash.allTime")} {d.orders_total} · <Link href="/admin/orders/?view=requests">{t("a.dash.requests", { n: d.requests_open })} →</Link></small></div>
        <div className={s.kpi}><span>{t("a.nav.products")}</span><b>{d.products_total}</b><small>{t("a.dash.published", { n: d.products_published })}</small></div>
        <div className={s.kpi}><span>{t("a.dash.lowStock")}</span><b className={d.low_stock ? s.warnText : ""}>{d.low_stock}</b><small><Link href="/admin/inventory/?filter=low">{t("a.dash.reviewInv")} →</Link></small></div>
      </div>

      <div className={s.grid2}>
        <section className={s.card}>
          <h2 className={s.h3}>{t("a.dash.sales")}</h2>
          <div className={s.chart} role="img" aria-label={t("a.dash.sales")}>
            {d.daily.map((x) => (
              <div key={x.day} className={s.barCol} title={`${x.day}: ${money(Number(x.revenue))}, ${x.orders}`}>
                <span style={{ height: `${(Number(x.revenue) / maxRev) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className={s.chartAxis}><span>{d.daily[0]?.day}</span><span>{d.daily[d.daily.length - 1]?.day}</span></div>
          <div className={s.split}>
            <div><span className={s.dotTyn} />TYN {money(Number(d.brand_revenue.tyn ?? 0))}</div>
            <div><span className={s.dotPa} />PROATHLETIC {money(Number(d.brand_revenue.proathletic ?? 0))}</div>
          </div>
        </section>
        <section className={s.card}>
          <h2 className={s.h3}>{t("conf.status")}</h2>
          {Object.keys(d.status_counts).length === 0 ? (
            <p className={s.muted}>{t("a.dash.noOrders")}</p>
          ) : (
            <ul className={s.statusBars}>
              {Object.entries(d.status_counts).map(([k, v]) => (
                <li key={k}>
                  <StatusBadge value={k} />
                  <div className={s.track}><span style={{ width: `${(Number(v) / statusTotal) * 100}%` }} /></div>
                  <b>{v}</b>
                </li>
              ))}
            </ul>
          )}
          <p className={s.muted} style={{ marginTop: 16 }}>{t("a.dash.subs", { n: d.subscribers })} · {t("a.dash.unread", { n: d.unread_messages })} · <Link href="/admin/customers/">{t("a.open")}</Link></p>
        </section>
      </div>

      <div className={s.grid2}>
        <section className={s.card}>
          <div className={s.cardHead}><h2 className={s.h3}>{t("a.dash.recent")}</h2><Link href="/admin/orders/">{t("a.dash.allOrders")} →</Link></div>
          {orders.loading ? <Loading /> : recent.length === 0 ? <p className={s.muted}>{t("a.dash.noOrders")}</p> : (
            <table className={s.table}>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/view/?id=${o.id}`} className={s.strong}>{o.order_number}</Link><br /><small className={s.muted}>{formatDate(o.created_at, intlLocale(lang))}</small></td>
                    <td>{o.customer_name || t("a.ord.noName")}</td>
                    <td><StatusBadge value={o.status} /></td>
                    <td className={s.num}>{money(Number(o.total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className={s.card}>
          <div className={s.cardHead}><h2 className={s.h3}>{t("a.dash.lowTitle")}</h2><Link href="/admin/inventory/?filter=low">{t("a.nav.inventory")} →</Link></div>
          {products.loading ? <Loading /> : low.length === 0 ? <p className={s.muted}>{t("a.dash.allStocked")}</p> : (
            <table className={s.table}>
              <tbody>
                {low.map(({ p, v }) => (
                  <tr key={v.id}>
                    <td><BrandBadge brand={p.brand} /></td>
                    <td><Link href={`/admin/products/edit/?id=${p.id}`}>{loc(p, "name", lang)}</Link><br /><small className={s.muted}>{v.color} / {v.size} · {v.sku}</small></td>
                    <td className={s.num}><b className={v.stock === 0 ? s.errText : s.warnText}>{v.stock}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
