import type { Metadata } from "next";
import { CartPage } from "@/components/platform/CartPage";

export const metadata: Metadata = { title: "Your bag — TYN × PROATHLETIC", robots: { index: false } };
export default function Page() { return <CartPage />; }
