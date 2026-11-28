import type { Metadata } from "next";
import { TynContact } from "@/components/tyn/Pages";
import { getBrandContent } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Contact", description: "Contact the TYN team in Almaty." };

export default async function Page() {
  const { settings } = await getBrandContent("tyn");
  return <TynContact settings={settings} />;
}
