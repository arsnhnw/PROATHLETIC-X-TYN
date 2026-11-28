import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TynShopView } from "@/components/tyn/ShopView";
import { getCatalog, getCollectionSlugs } from "@/lib/data/catalog";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getCollectionSlugs("tyn")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCatalog("tyn")).collections.find((x) => x.slug === slug);
  return { title: c ? `${c.name} — ${c.subtitle ?? "Collection"}` : "Collection", description: c?.description ?? undefined, openGraph: c?.image_url ? { images: [c.image_url] } : undefined };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog("tyn");
  const col = catalog.collections.find((c) => c.slug === slug);
  if (!col) notFound();
  return <TynShopView catalog={catalog} title={col.name} kazakh={col.subtitle ?? undefined} intro={col.description} image={col.image_url} collection={col.slug} crumbs={[{ href: "/tyn/collections/", label: "Collections" }]} />;
}
