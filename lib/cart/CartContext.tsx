"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getVariantsLive } from "@/lib/data/catalog";
import { effectivePrice } from "@/lib/format";
import type { Brand, Product, Variant } from "@/lib/types";

export interface CartItem {
  variantId: string;
  productId: string;
  brand: Brand;
  slug: string;
  name: string;
  image: string | null;
  color: string;
  size: string;
  sku: string;
  price: number;
  compareAt: number | null;
  quantity: number;
  maxQuantity: number;
}

/** `key` is an i18n key; vars are interpolated by the UI. */
export interface CartNotice {
  variantId: string;
  key: string;
  vars: Record<string, string | number>;
}
export interface AddResult {
  ok: boolean;
  key?: string;
  vars?: Record<string, string | number>;
}

interface CartState {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  isOpen: boolean;
  lastAdded: CartItem | null;
  notices: CartNotice[];
  open: () => void;
  close: () => void;
  add: (product: Product, variant: Variant, quantity?: number) => AddResult;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  validate: () => Promise<CartNotice[]>;
}

const CartCtx = createContext<CartState | null>(null);
const KEY = "tp-cart-v1";
const MAX_PER_LINE = 10;

function readStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.variantId === "string" && i.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);
  const [notices, setNotices] = useState<CartNotice[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    setItems(readStorage());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setItems(readStorage());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable (private mode) — cart still works for this tab */
    }
  }, [items, ready]);

  const add = useCallback<CartState["add"]>((product, variant, quantity = 1) => {
    if (!product.is_published || !variant.is_active) return { ok: false, key: "cart.err.unavailable" };
    if (variant.stock <= 0) return { ok: false, key: "cart.err.soldout" };
    const existing = itemsRef.current.find((i) => i.variantId === variant.id);
    const max = Math.min(variant.stock, MAX_PER_LINE);
    const nextQty = Math.min((existing?.quantity ?? 0) + quantity, max);
    if (existing && existing.quantity >= max) return { ok: false, key: "cart.err.max", vars: { n: max } };
    const imgs = [...product.images].sort((a, b) => a.position - b.position);
    const image = imgs.find((i) => i.color === variant.color)?.url ?? imgs[0]?.url ?? null;
    const item: CartItem = {
      variantId: variant.id,
      productId: product.id,
      brand: product.brand,
      slug: product.slug,
      name: product.name,
      image,
      color: variant.color,
      size: variant.size,
      sku: variant.sku,
      price: effectivePrice(product, variant),
      compareAt: product.sale_price != null && product.sale_price < product.price ? product.price : null,
      quantity: nextQty,
      maxQuantity: max,
    };
    setItems((prev) => (existing ? prev.map((i) => (i.variantId === variant.id ? item : i)) : [...prev, item]));
    setLastAdded(item);
    setOpen(true);
    return { ok: true };
  }, []);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setItems((prev) =>
      prev.flatMap((i) => {
        if (i.variantId !== variantId) return [i];
        const q = Math.max(0, Math.min(quantity, i.maxQuantity));
        return q === 0 ? [] : [{ ...i, quantity: q }];
      }),
    );
  }, []);

  const remove = useCallback((variantId: string) => setItems((prev) => prev.filter((i) => i.variantId !== variantId)), []);
  const clear = useCallback(() => setItems([]), []);

  /** Re-check every line against live inventory and prices. */
  const validate = useCallback(async () => {
    const current = itemsRef.current;
    if (current.length === 0) return [];
    const live = await getVariantsLive(current.map((i) => i.variantId));
    const found: CartNotice[] = [];
    for (const i of current) {
      const l = live.get(i.variantId);
      if (!l || !l.available) found.push({ variantId: i.variantId, key: "cart.notice.removed", vars: { name: i.name, color: i.color, size: i.size } });
      else if (l.stock <= 0) found.push({ variantId: i.variantId, key: "cart.notice.soldout", vars: { name: i.name, color: i.color, size: i.size } });
      else {
        const max = Math.min(l.stock, MAX_PER_LINE);
        if (i.quantity > max) found.push({ variantId: i.variantId, key: "cart.notice.qty", vars: { n: max, name: i.name, size: i.size } });
        if (l.price !== i.price) found.push({ variantId: i.variantId, key: "cart.notice.price", vars: { name: i.name } });
      }
    }
    // applied to the bag as it is now: the customer may have changed it while we were checking
    setItems((prev) =>
      prev.flatMap((i) => {
        if (!current.some((c) => c.variantId === i.variantId)) return [i];
        const l = live.get(i.variantId);
        if (!l || !l.available || l.stock <= 0) return [];
        const max = Math.min(l.stock, MAX_PER_LINE);
        return [{ ...i, quantity: Math.min(i.quantity, max), maxQuantity: max, price: l.price }];
      }),
    );
    setNotices(found);
    return found;
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      ready,
      isOpen,
      lastAdded,
      notices,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      setQuantity,
      remove,
      clear,
      validate,
    }),
    [items, ready, isOpen, lastAdded, notices, add, setQuantity, remove, clear, validate],
  );

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
