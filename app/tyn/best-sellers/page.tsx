import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Best sellers", description: "The TYN pieces our community wears most." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} preset="bestsellers" title="Best sellers" kazakh="Ең көп сатылатын" intro="The pieces our community reaches for again and again." crumbs={[{ href: "/tyn/shop/", label: "Shop" }]} />;
}
