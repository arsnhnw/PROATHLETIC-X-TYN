import type { Metadata } from "next";
import { TynCollectionsIndex } from "@/components/tyn/Pages";
import { getCatalog } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Collections", description: "BELGI, KÜNDELIKTI, QURYLYM, ASYQPA and DALA — TYN collections." };

export default async function Page() {
  return <TynCollectionsIndex catalog={await getCatalog("tyn")} />;
}
