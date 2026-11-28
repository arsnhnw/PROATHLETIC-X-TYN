import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Shop all", description: "Shop every TYN piece — graphic tees, basics, construction line, fleece and accessories." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} titleKey="nav.allProducts" kazakh="Барлық өнімдер" introKey="tyn.shop.intro" />;
}
