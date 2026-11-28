"use client";

import { useEffect, useRef, useState } from "react";
import { isSupabaseConfigured } from "@/lib/config";
import type { Brand, Product } from "@/lib/types";

/**
 * Starts from build-time data (static HTML, good for SEO) and, when Supabase is
 * connected, refreshes from the live database on mount so admin changes appear
 * without a rebuild.
 */
export function useLive<T>(initial: T, loader: () => Promise<T>, deps: unknown[] = []): { data: T; loading: boolean; error: string | null } {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    setLoading(true);
    loaderRef
      .current()
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "Could not load live data"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error };
}

const RV_KEY = "tp-recently-viewed";

export function pushRecentlyViewed(brand: Brand, slug: string) {
  try {
    const list: { brand: Brand; slug: string }[] = JSON.parse(localStorage.getItem(RV_KEY) || "[]");
    const next = [{ brand, slug }, ...list.filter((x) => !(x.brand === brand && x.slug === slug))].slice(0, 12);
    localStorage.setItem(RV_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function useRecentlyViewed(brand: Brand, exclude: string, products: Product[]): Product[] {
  const [list, setList] = useState<Product[]>([]);
  useEffect(() => {
    try {
      const raw: { brand: Brand; slug: string }[] = JSON.parse(localStorage.getItem(RV_KEY) || "[]");
      const slugs = raw.filter((x) => x.brand === brand && x.slug !== exclude).map((x) => x.slug);
      setList(slugs.map((s) => products.find((p) => p.slug === s)).filter(Boolean).slice(0, 4) as Product[]);
    } catch {
      setList([]);
    }
  }, [brand, exclude, products]);
  return list;
}

export function useLockBody(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

export function useEscape(handler: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const fn = (e: KeyboardEvent) => e.key === "Escape" && handler();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [handler, active]);
}
