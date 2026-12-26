import type { Metadata } from "next";
import { ToCatalog } from "@/components/catalog/ToCatalog";

export const metadata: Metadata = { title: "Best sellers", robots: { index: false } };

/** Old TYN address: everything is sold in the shared catalogue now. */
export default function Page() {
  return <ToCatalog query="view=bestsellers&brand=tyn" />;
}
