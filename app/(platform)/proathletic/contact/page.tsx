import type { Metadata } from "next";
import { PaContact } from "@/components/proathletic/Pages";

export const metadata: Metadata = { title: "Contact", description: "Contact the PROATHLETIC team." };

export default function Page() {
  return <PaContact />;
}
