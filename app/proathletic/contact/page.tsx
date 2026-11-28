import type { Metadata } from "next";
import { PaContact } from "@/components/proathletic/Pages";
import { getBrandContent } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Contact", description: "Contact the PROATHLETIC team." };

export default async function Page() {
  const { settings } = await getBrandContent("proathletic");
  return <PaContact settings={settings} />;
}
