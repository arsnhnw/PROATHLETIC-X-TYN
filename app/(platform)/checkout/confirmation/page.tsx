import type { Metadata } from "next";
import { ConfirmationPage } from "@/components/platform/ConfirmationPage";

export const metadata: Metadata = { title: "Order confirmation — TYN × PROATHLETIC", robots: { index: false } };
export default function Page() { return <ConfirmationPage />; }
