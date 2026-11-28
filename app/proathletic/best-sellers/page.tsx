import type { Metadata } from "next";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Best sellers", description: "The kit athletes come back for." };

export default async function Page() {
  const catalog = await getCatalog("proathletic");
  return <PaShopView catalog={catalog} preset="bestsellers" title="Best sellers" label="Best sellers" intro="The kit athletes come back for." />;
}
