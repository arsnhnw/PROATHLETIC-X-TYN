import type { Metadata } from "next";
import { CheckoutPage } from "@/components/platform/CheckoutPage";

export const metadata: Metadata = { title: "Checkout — TYN × PROATHLETIC", robots: { index: false } };
export default function Page() { return <CheckoutPage />; }
