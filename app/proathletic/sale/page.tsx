import type { Metadata } from "next";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Sale", description: "Performance gear at reduced prices. Limited sizes." };

export default async function Page() {
  const catalog = await getCatalog("proathletic");
  return <PaShopView catalog={catalog} preset="sale" title="Sale" label="Sale" intro="Performance gear at reduced prices. Limited sizes." />;
}
