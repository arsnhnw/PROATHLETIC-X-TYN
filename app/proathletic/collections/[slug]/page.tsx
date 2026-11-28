import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaShopView } from "@/components/proathletic/ShopView";
import { getCatalog, getCollectionSlugs } from "@/lib/data/catalog";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCollectionSlugs("proathletic")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCatalog("proathletic")).collections.find((x) => x.slug === slug);
  return { title: c ? `${c.name} — ${c.subtitle ?? "Collection"}` : "Collection", description: c?.description ?? undefined, openGraph: c?.image_url ? { images: [c.image_url] } : undefined };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog("proathletic");
  const col = catalog.collections.find((c) => c.slug === slug);
  if (!col) notFound();
  return <PaShopView catalog={catalog} title={col.name} label={col.subtitle ?? "Collection"} intro={col.description} image={col.image_url} collection={col.slug} hot={col.slug === "neon-protocol"} />;
}
