import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Sale", description: "TYN pieces at reduced prices." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} preset="sale" title="Sale" kazakh="Жеңілдік" intro="Selected pieces at reduced prices, while sizes last." crumbs={[{ href: "/tyn/shop/", label: "Shop" }]} />;
}
