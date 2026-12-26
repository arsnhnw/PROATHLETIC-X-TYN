import type { Metadata } from "next";
import type { ReactNode } from "react";
import { paBody, paDisplay } from "../../fonts";
import "@/styles/proathletic/theme.css";

export const metadata: Metadata = {
  title: { default: "PROATHLETIC — Performance apparel", template: "%s · PROATHLETIC" },
  description: "PROATHLETIC makes performance training, running and fight apparel. Engineered for athletes who train with intent.",
};

/** Brand look (colours, type) for PROATHLETIC pages; header, bag and footer come from the shared store shell. */
export default function PaLayout({ children }: { children: ReactNode }) {
  return <div data-brand="proathletic" className={`${paDisplay.variable} ${paBody.variable}`}>{children}</div>;
}
