import type { Metadata } from "next";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Sale", description: "Performance gear at reduced prices. Limited sizes." };

export default async function Page() {
  const catalog = await getCatalog("proathletic");
  return <PaShopView catalog={catalog} preset="sale" titleKey="nav.sale" labelKey="nav.sale" introKey="pa.sale.intro" />;
}
