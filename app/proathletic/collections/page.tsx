import type { Metadata } from "next";
import { PaCollectionsIndex } from "@/components/proathletic/Pages";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Sports & collections", description: "Fight Camp, Velocity, Iron, Recovery and limited drops." };

export default async function Page() {
  return <PaCollectionsIndex catalog={await getCatalog("proathletic")} />;
}
