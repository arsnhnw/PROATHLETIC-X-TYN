import type { Metadata } from "next";
import { ShippingPage } from "@/components/platform/InfoPage";

export const metadata: Metadata = { title: "Доставка · Shipping — TYN × PROATHLETIC", description: "Доставку согласуем с вами в WhatsApp." };
export default function Page() { return <ShippingPage />; }
