import type { Metadata } from "next";
import type { ReactNode } from "react";
import { platformBody } from "../fonts";

export const metadata: Metadata = { title: "Admin — TYN × PROATHLETIC", robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <div className={platformBody.variable}>{children}</div>;
}
