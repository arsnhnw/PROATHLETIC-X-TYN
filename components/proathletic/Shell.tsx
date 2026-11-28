"use client";

import type { ReactNode } from "react";
import { CartDrawer } from "@/components/shared/CartDrawer";
import { DemoNotice } from "@/components/shared/DemoNotice";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { locList, useI18n } from "@/lib/i18n";
import type { BrandContent, Catalog } from "@/lib/types";
import { PaFooter } from "./Footer";
import { PaHeader } from "./Header";
import o from "@/styles/proathletic/overlays.module.css";
import l from "@/styles/proathletic/layout.module.css";

export function PaShell({ catalog: c0, content: k0, children }: { catalog: Catalog; content: BrandContent; children: ReactNode }) {
  const { data: catalog } = useLive(c0, () => getCatalog("proathletic"));
  const { data: content } = useLive(k0, () => getBrandContent("proathletic"));
  const { t, lang } = useI18n();
  return (
    <>
      <a href="#main" className={l.skip}>{t("common.skip")}</a>
      <DemoNotice styles={l} />
      <PaHeader categories={catalog.categories} collections={catalog.collections} announcements={locList(content.settings, "announcements", lang)} />
      <main id="main">{children}</main>
      <PaFooter categories={catalog.categories} collections={catalog.collections} settings={content.settings} />
      <CartDrawer styles={o} freeShippingThreshold={content.settings.free_shipping_threshold} currency={content.settings.currency} emptyText="pa.cart.emptyText" checkoutLabel="pa.cart.checkout" />
    </>
  );
}
