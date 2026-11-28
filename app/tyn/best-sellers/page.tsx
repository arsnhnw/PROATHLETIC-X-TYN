import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Best sellers", description: "The TYN pieces our community wears most." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} preset="bestsellers" titleKey="nav.bestSellers" kazakh="Ең көп сатылатын" introKey="tyn.best.intro" crumbs={[{ href: "/tyn/shop/", label: "nav.shop" }]} />;
}
