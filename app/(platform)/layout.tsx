import type { ReactNode } from "react";
import { PlatformShell } from "@/components/platform/Shell";
import { getSite } from "@/lib/data/catalog";
import { platformBody } from "../fonts";
import "../pa-fonts";

/** One shell for the whole store: same header, search, bag and footer on every page of both brands. */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  return (
    <div className={platformBody.variable}>
      <PlatformShell site={site}>{children}</PlatformShell>
    </div>
  );
}
