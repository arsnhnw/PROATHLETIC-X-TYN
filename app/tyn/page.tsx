import { TynHome } from "@/components/tyn/Home";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";

export default async function TynHomePage() {
  const [catalog, content] = await Promise.all([getCatalog("tyn"), getBrandContent("tyn")]);
  return <TynHome catalog={catalog} content={content} />;
}
