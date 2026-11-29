"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured } from "@/lib/config";
import { getBrandContent, seedSettings } from "@/lib/data/catalog";
import type { Brand, StoreSettings } from "@/lib/types";

/**
 * Settings of both brands (shipping rules, WhatsApp number…). Starts from the
 * seed values and refreshes from the database; `ready` turns true once the live
 * values are in (immediately in demo mode).
 */
export function useStoreSettings() {
  const [settings, setSettings] = useState<StoreSettings[]>([seedSettings("tyn"), seedSettings("proathletic")]);
  const [ready, setReady] = useState(!isSupabaseConfigured);
  useEffect(() => {
    Promise.all([getBrandContent("tyn"), getBrandContent("proathletic")])
      .then(([a, b]) => setSettings([a.settings, b.settings]))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);
  return { settings, ready };
}

/**
 * Display-only shipping estimate. Mirrors the rule in the place_order SQL function:
 * the cheapest flat rate of the brands in the bag, free when the subtotal reaches
 * the lowest free-shipping threshold. The database result is authoritative.
 */
export function useShippingSettings(brands: Brand[], subtotal: number) {
  const { settings, ready } = useStoreSettings();
  const relevant = settings.filter((st) => brands.includes(st.brand));
  const list = relevant.length ? relevant : settings;
  const flat = Math.min(...list.map((x) => x.shipping_flat));
  const threshold = Math.min(...list.map((x) => x.free_shipping_threshold));
  const fee = brands.length === 0 || subtotal >= threshold ? 0 : flat;
  return { fee, threshold, remaining: Math.max(0, threshold - subtotal), settings, ready };
}
