import type { Metadata } from "next";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "New", description: "Just dropped. The latest performance kit." };

export default async function Page() {
  const catalog = await getCatalog("proathletic");
  return <PaShopView catalog={catalog} preset="new" titleKey="pa.nav.new" labelKey="pa.nav.new" introKey="pa.new.intro" />;
}
