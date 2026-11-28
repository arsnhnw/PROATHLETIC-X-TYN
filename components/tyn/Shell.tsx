"use client";

import type { ReactNode } from "react";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import type { BrandContent, Catalog } from "@/lib/types";
import { TynFooter } from "./Footer";
import { TynHeader } from "./Header";
import o from "@/styles/tyn/overlays.module.css";
import l from "@/styles/tyn/layout.module.css";

export function TynShell({ catalog: c0, content: k0, children }: { catalog: Catalog; content: BrandContent; children: ReactNode }) {
  const { data: catalog } = useLive(c0, () => getCatalog("tyn"));
  const { data: content } = useLive(k0, () => getBrandContent("tyn"));
  return (
    <>
      <a href="#main" className={l.skip}>Skip to content</a>
      <DemoNotice styles={l} />
      <TynHeader categories={catalog.categories} collections={catalog.collections} announcements={content.settings.announcements} />
      <main id="main">{children}</main>
      <TynFooter categories={catalog.categories} collections={catalog.collections} settings={content.settings} />
      <CartDrawer styles={o} freeShippingThreshold={content.settings.free_shipping_threshold} currency={content.settings.currency} title="Your bag" emptyTitle="Your bag is empty" emptyText="Асықпа — take your time. Start with our best sellers." />
    </>
  );
}
