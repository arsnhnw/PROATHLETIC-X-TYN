import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaProductView } from "@/components/proathletic/ProductView";
import { assetUrl } from "@/lib/config";
import { getCatalog, getProduct, getProductSlugs } from "@/lib/data/catalog";
import { effectivePrice } from "@/lib/format";

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getProductSlugs("proathletic")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct("proathletic", slug);
  if (!p) return { title: "Product" };
  return { title: p.name, description: p.short_description ?? undefined, openGraph: { images: p.images[0] ? [assetUrl(p.images[0].url)] : [] } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, catalog] = await Promise.all([getProduct("proathletic", slug), getCatalog("proathletic")]);
  if (!product) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description,
    brand: { "@type": "Brand", name: "PROATHLETIC" },
    image: product.images.map((i) => assetUrl(i.url)),
    offers: { "@type": "Offer", priceCurrency: product.currency, price: effectivePrice(product), availability: product.variants.some((v) => v.stock > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PaProductView product={product} catalog={catalog} />
    </>
  );
}
