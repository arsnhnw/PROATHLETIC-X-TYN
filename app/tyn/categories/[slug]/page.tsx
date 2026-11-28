import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog, getCategorySlugs } from "@/lib/data/catalog";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCategorySlugs("tyn")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCatalog("tyn")).categories.find((x) => x.slug === slug);
  return { title: c ? c.name : "Category", description: c?.description ?? `Shop TYN ${c?.name ?? ""}.` };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog("tyn");
  const cat = catalog.categories.find((c) => c.slug === slug);
  if (!cat) notFound();
  return <TynShopView catalog={catalog} title={cat.name} intro={cat.description} category={cat.slug} crumbs={[{ href: "/tyn/shop/", label: "Shop" }]} />;
}
