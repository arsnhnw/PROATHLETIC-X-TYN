import type { Metadata } from "next";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Shop all", description: "All PROATHLETIC performance apparel — training, running, fight and recovery." };

export default async function Page() {
  const catalog = await getCatalog("proathletic");
  return <PaShopView catalog={catalog} preset="all" title="Shop all" label="Shop all" intro="All PROATHLETIC performance apparel — training, running, fight and recovery." />;
}
