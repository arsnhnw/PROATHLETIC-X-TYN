import type { Metadata } from "next";
import { ToCatalog } from "@/components/catalog/ToCatalog";
import { getCategorySlugs } from "@/lib/data/catalog";

export const metadata: Metadata = { title: "Category", robots: { index: false } };
export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCategorySlugs("proathletic")).map((slug) => ({ slug }));
}

/** Old PROATHLETIC address: opens the shared catalogue with this category selected. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToCatalog query={`view=proathletic&category=${slug}`} />;
}
