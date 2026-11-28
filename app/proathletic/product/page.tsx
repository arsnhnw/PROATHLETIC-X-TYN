import type { Metadata } from "next";
import { PaProductFallback } from "@/components/proathletic/ProductFallback";

export const metadata: Metadata = { title: "Product", robots: { index: false } };

export default function Page() {
  return <PaProductFallback />;
}
