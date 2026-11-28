"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useClientProduct } from "@/lib/useClientProduct";
import { PaProductView } from "./ProductView";
import s from "@/styles/proathletic/pages.module.css";

export function PaProductFallback() {
  const st = useClientProduct("proathletic");
  const { t } = useI18n();
  if (st.status === "ready" && st.product && st.catalog) return <PaProductView product={st.product} catalog={st.catalog} />;
  if (st.status === "loading")
    return (
      <div className={`pa-container ${s.loadingPdp}`} aria-busy="true" aria-label={t("common.loading")}>
        <div className="pa-skeleton" />
        <div><div className="pa-skeleton" style={{ height: 56, width: "80%" }} /><div className="pa-skeleton" style={{ height: 24, width: "30%", marginTop: 16 }} /><div className="pa-skeleton" style={{ height: 160, marginTop: 32 }} /></div>
      </div>
    );
  return (
    <div className={`pa-container ${s.notFound}`}>
      <h1 className="pa-display">{t(st.status === "error" ? "common.errorTitle" : "pdp.notFound")}</h1>
      <p>{st.status === "error" ? st.error : t("pdp.noLonger")}</p>
      <Link href="/proathletic/shop/" className="pa-btn">{t("common.backToShop")}</Link>
    </div>
  );
}
