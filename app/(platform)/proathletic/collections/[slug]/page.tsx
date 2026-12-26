import type { Metadata } from "next";
import { ToCatalog } from "@/components/catalog/ToCatalog";
import { getCollectionSlugs } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Collection", robots: { index: false } };
export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCollectionSlugs("proathletic")).map((slug) => ({ slug }));
}

/** Old PROATHLETIC address: opens the shared catalogue with this collection selected. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToCatalog query={`view=proathletic&collection=${slug}`} />;
}
