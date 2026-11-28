import type { Metadata } from "next";
import { TynAbout } from "@/components/tyn/Pages";

export const metadata: Metadata = { title: "About TYN", description: "TYN is a modern Kazakh streetwear brand from Almaty — Kazakh ornament and language, heavyweight cotton, international cut." };

export default function Page() {
  return <TynAbout />;
}
