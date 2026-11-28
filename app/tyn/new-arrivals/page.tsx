import type { Metadata } from "next";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "New arrivals", description: "The latest TYN drops." };

export default async function Page() {
  const catalog = await getCatalog("tyn");
  return <TynShopView catalog={catalog} preset="new" titleKey="nav.newIn" kazakh="Жаңа түсімдер" introKey="tyn.new.intro" crumbs={[{ href: "/tyn/shop/", label: "nav.shop" }]} />;
}
