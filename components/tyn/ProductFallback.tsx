"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useClientProduct } from "@/lib/useClientProduct";
import { OrnamentDivider } from "./Ornaments";
import { TynProductView } from "./ProductView";
import s from "@/styles/tyn/pages.module.css";

export function TynProductFallback() {
  const st = useClientProduct("tyn");
  const { t } = useI18n();
  if (st.status === "ready" && st.product && st.catalog) return <TynProductView product={st.product} catalog={st.catalog} />;
  if (st.status === "loading")
    return (
      <div className={`tyn-container ${s.loadingPdp}`} aria-busy="true" aria-label={t("common.loading")}>
        <div className="tyn-skeleton" />
        <div><div className="tyn-skeleton" style={{ height: 40, width: "70%" }} /><div className="tyn-skeleton" style={{ height: 20, width: "30%", marginTop: 16 }} /><div className="tyn-skeleton" style={{ height: 120, marginTop: 32 }} /></div>
      </div>
    );
  return (
    <div className={`tyn-container ${s.notFound}`}>
      <OrnamentDivider className={s.divider} />
      <h1 className="tyn-display">{t(st.status === "error" ? "common.errorTitle" : "pdp.notFound")}</h1>
      <p>{st.status === "error" ? st.error : t("pdp.notFoundText")}</p>
      <Link href="/tyn/shop/" className="tyn-btn">{t("common.backToShop")}</Link>
    </div>
  );
}
