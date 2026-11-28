import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PaShell } from "@/components/proathletic/Shell";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { paBody, paDisplay } from "../fonts";
import "../pa-fonts";
import "@/styles/proathletic/theme.css";

export const metadata: Metadata = {
  title: { default: "PROATHLETIC — Performance apparel", template: "%s · PROATHLETIC" },
  description: "PROATHLETIC makes performance training, running and fight apparel. Engineered for athletes who train with intent.",
};

export default async function PaLayout({ children }: { children: ReactNode }) {
  const [catalog, content] = await Promise.all([getCatalog("proathletic"), getBrandContent("proathletic")]);
  return (
    <div data-brand="proathletic" className={`${paDisplay.variable} ${paBody.variable}`}>
      <PaShell catalog={catalog} content={content}>{children}</PaShell>
    </div>
  );
}
