import type { Metadata } from "next";
import { ShippingPage } from "@/components/platform/InfoPage";

export const metadata: Metadata = { title: "Доставка · Shipping — TYN × PROATHLETIC", description: "Сроки и стоимость доставки по Казахстану." };
export default function Page() { return <ShippingPage />; }
