"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

/** Forwards an old brand-shop address to the shared catalogue, so saved links keep working. */
export function ToCatalog({ query }: { query: string }) {
  const router = useRouter();
  const { t } = useI18n();
  const href = `/?${query}#catalog`;
  useEffect(() => router.replace(href), [router, href]);
  return (
    <p style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <Link href={href}>{t("nav.catalog")} →</Link>
    </p>
  );
}
