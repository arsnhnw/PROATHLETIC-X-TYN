"use client";

import Link from "next/link";
import { useClientProduct } from "@/lib/useClientProduct";
import { PaProductView } from "./ProductView";
import s from "@/styles/proathletic/pages.module.css";

export function PaProductFallback() {
  const st = useClientProduct("proathletic");
  if (st.status === "ready" && st.product && st.catalog) return <PaProductView product={st.product} catalog={st.catalog} />;
  if (st.status === "loading")
    return (
      <div className={`pa-container ${s.loadingPdp}`} aria-busy="true" aria-label="Loading product">
        <div className="pa-skeleton" />
        <div><div className="pa-skeleton" style={{ height: 56, width: "80%" }} /><div className="pa-skeleton" style={{ height: 24, width: "30%", marginTop: 16 }} /><div className="pa-skeleton" style={{ height: 160, marginTop: 32 }} /></div>
      </div>
    );
  return (
    <div className={`pa-container ${s.notFound}`}>
      <h1 className="pa-display">{st.status === "error" ? "Error" : "Not found"}</h1>
      <p>{st.status === "error" ? st.error : "This product is no longer available."}</p>
      <Link href="/proathletic/shop/" className="pa-btn">Back to shop</Link>
    </div>
  );
}
