import type { ReactNode } from "react";
import s from "@/styles/shared/platform.module.css";

/** Centred column for text and commerce pages (bag, checkout, search, help). */
export default function PagesLayout({ children }: { children: ReactNode }) {
  return <div className={s.page}>{children}</div>;
}
