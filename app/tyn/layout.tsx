import type { Metadata } from "next";
import type { ReactNode } from "react";
import { TynShell } from "@/components/tyn/Shell";
import { getBrandContent, getCatalog } from "@/lib/data/catalog";
import { tynBody, tynDisplay, tynSerif } from "../fonts";
import "../tyn-fonts";
import "@/styles/tyn/theme.css";

export const metadata: Metadata = {
  title: { default: "TYN — Kazakh heritage × modern streetwear", template: "%s · TYN" },
  description: "TYN is a modern Kazakh streetwear brand from Almaty. Heavyweight tees, fleece and utility pieces rooted in Kazakh ornament and language.",
};

export default async function TynLayout({ children }: { children: ReactNode }) {
  const [catalog, content] = await Promise.all([getCatalog("tyn"), getBrandContent("tyn")]);
  return (
    <div data-brand="tyn" className={`${tynDisplay.variable} ${tynBody.variable} ${tynSerif.variable}`}>
      <TynShell catalog={catalog} content={content}>{children}</TynShell>
    </div>
  );
}
