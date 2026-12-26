import type { Metadata } from "next";
import { StoreHome } from "@/components/catalog/StoreHome";
import { getAllPartners, getStore } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "TYN × PROATHLETIC",
  description: "Единый каталог TYN и PROATHLETIC: спортивная и повседневная одежда из Алматы.",
};

export default async function Page() {
  const [store, partners] = await Promise.all([getStore(), getAllPartners()]);
  return <StoreHome store={store} partners={partners} />;
}
