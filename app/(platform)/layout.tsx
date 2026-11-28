import type { ReactNode } from "react";
import { PlatformShell } from "@/components/platform/Shell";
import { platformBody } from "../fonts";

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <div className={platformBody.variable}>
      <PlatformShell>{children}</PlatformShell>
    </div>
  );
}
