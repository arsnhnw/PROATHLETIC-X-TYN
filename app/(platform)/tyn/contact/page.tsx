import type { Metadata } from "next";
import { TynContact } from "@/components/tyn/Pages";

export const metadata: Metadata = { title: "Contact", description: "Contact the TYN team in Almaty." };

export default function Page() {
  return <TynContact />;
}
