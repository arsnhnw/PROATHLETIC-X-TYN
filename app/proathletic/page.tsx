import { PaHome } from "@/components/proathletic/Home";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";

export default async function Page() {
  const [catalog, content] = await Promise.all([getCatalog("proathletic"), getBrandContent("proathletic")]);
  return <PaHome catalog={catalog} content={content} />;
}
