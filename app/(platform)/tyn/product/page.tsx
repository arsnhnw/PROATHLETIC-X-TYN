import type { Metadata } from "next";
import { TynProductFallback } from "@/components/tyn/ProductFallback";

export const metadata: Metadata = { title: "Product", robots: { index: false } };

export default function Page() {
  return <TynProductFallback />;
}
