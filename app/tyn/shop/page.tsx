import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Shop all", description: "Shop every TYN piece — graphic tees, basics, construction line, fleece and accessories." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} title="Shop all" kazakh="Барлық өнімдер" intro="Every TYN piece in one place — from the BELGI graphic tees to the ASYQPA slow-life drop." />;
}
