import type { Metadata } from "next";
import { ToCatalog } from "@/components/catalog/ToCatalog";

export const metadata: Metadata = { title: "Collection", robots: { index: false } };

/** Old PROATHLETIC address: everything is sold in the shared catalogue now. */
export default function Page() {
  return <ToCatalog query="view=collection&brand=proathletic" />;
}
