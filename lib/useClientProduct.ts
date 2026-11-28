"use client";

import { useEffect, useState } from "react";
import { getCatalog, getProduct } from "@/lib/data/catalog";
import type { Brand, Catalog, Product } from "@/lib/types";

/**
 * Loads a product by ?slug= on the client. Used for products created in /admin
 * after the last static build (the 404 page forwards /<brand>/products/<slug>/ here).
 */
export function useClientProduct(brand: Brand) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "missing" | "error"; product?: Product; catalog?: Catalog; slug?: string; error?: string }>({ status: "loading" });
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("slug") || "";
    if (!slug) {
      setState({ status: "missing" });
      return;
    }
    Promise.all([getProduct(brand, slug), getCatalog(brand)])
      .then(([product, catalog]) => setState(product ? { status: "ready", product, catalog, slug } : { status: "missing", slug }))
      .catch((e: unknown) => setState({ status: "error", error: e instanceof Error ? e.message : "Unknown error" }));
  }, [brand]);
  return state;
}
