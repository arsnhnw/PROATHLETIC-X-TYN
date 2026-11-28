import type { Metadata } from "next";
import { PaAbout } from "@/components/proathletic/Pages";

export const metadata: Metadata = { title: "About", description: "PROATHLETIC builds performance apparel for athletes who train with intent." };

export default function Page() {
  return <PaAbout />;
}
