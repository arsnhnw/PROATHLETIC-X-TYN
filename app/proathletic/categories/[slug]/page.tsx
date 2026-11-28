import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog, getCategorySlugs } from "@/lib/data/catalog";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCategorySlugs("proathletic")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCatalog("proathletic")).categories.find((x) => x.slug === slug);
  return { title: c ? c.name : "Category", description: c?.description ?? `Shop PROATHLETIC ${c?.name ?? ""}.` };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog("proathletic");
  const cat = catalog.categories.find((c) => c.slug === slug);
  if (!cat) notFound();
  return <PaShopView catalog={catalog} title={cat.name} label="Category" intro={cat.description} category={cat.slug} />;
}
