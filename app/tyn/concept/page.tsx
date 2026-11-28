import type { Metadata } from "next";
import { TynConcept } from "@/components/tyn/Pages";

export const metadata: Metadata = { title: "Concept book AW26", description: "The TYN AW26 concept: line sheets for the BELGI graphic tees, KÜNDELIKTI basics, QURYLYM construction line and the TYN graphic language." };

export default function Page() {
  return <TynConcept />;
}
