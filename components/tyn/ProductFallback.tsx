"use client";

import Link from "next/link";
import { useClientProduct } from "@/lib/useClientProduct";
import { OrnamentDivider } from "./Ornaments";
import { TynProductView } from "./ProductView";
import s from "@/styles/tyn/pages.module.css";

export function TynProductFallback() {
  const st = useClientProduct("tyn");
  if (st.status === "ready" && st.product && st.catalog) return <TynProductView product={st.product} catalog={st.catalog} />;
  if (st.status === "loading")
    return (
      <div className={`tyn-container ${s.loadingPdp}`} aria-busy="true" aria-label="Loading product">
        <div className="tyn-skeleton" />
        <div><div className="tyn-skeleton" style={{ height: 40, width: "70%" }} /><div className="tyn-skeleton" style={{ height: 20, width: "30%", marginTop: 16 }} /><div className="tyn-skeleton" style={{ height: 120, marginTop: 32 }} /></div>
      </div>
    );
  return (
    <div className={`tyn-container ${s.notFound}`}>
      <OrnamentDivider className={s.divider} />
      <h1 className="tyn-display">{st.status === "error" ? "Something went wrong" : "Product not found"}</h1>
      <p>{st.status === "error" ? st.error : "This piece may have sold out or been retired."}</p>
      <Link href="/tyn/shop/" className="tyn-btn">Back to shop</Link>
    </div>
  );
}
