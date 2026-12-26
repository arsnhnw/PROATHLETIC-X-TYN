import type { Metadata } from "next";
import type { ReactNode } from "react";
import { tynBody, tynDisplay, tynSerif } from "../../fonts";
import "../../tyn-fonts";
import "@/styles/tyn/theme.css";

export const metadata: Metadata = {
  title: { default: "TYN — Kazakh heritage × modern streetwear", template: "%s · TYN" },
  description: "TYN is a modern Kazakh streetwear brand from Almaty. Heavyweight tees, fleece and utility pieces rooted in Kazakh ornament and language.",
};

/** Brand look (colours, type) for TYN pages; header, bag and footer come from the shared store shell. */
export default function TynLayout({ children }: { children: ReactNode }) {
  return <div data-brand="tyn" className={`${tynDisplay.variable} ${tynBody.variable} ${tynSerif.variable}`}>{children}</div>;
}
