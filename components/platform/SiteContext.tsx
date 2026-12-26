"use client";

import { createContext, useContext, type ReactNode } from "react";
import { getSite } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import type { SiteSettings } from "@/lib/types";

const SiteCtx = createContext<SiteSettings | null>(null);

/** Store-wide settings from /admin → Site: main video, WhatsApp number, contacts, social links. */
export function SiteProvider({ site, children }: { site: SiteSettings; children: ReactNode }) {
  const { data } = useLive(site, getSite);
  return <SiteCtx.Provider value={data}>{children}</SiteCtx.Provider>;
}

export function useSite(): SiteSettings {
  const site = useContext(SiteCtx);
  if (!site) throw new Error("useSite must be used inside <SiteProvider>");
  return site;
}
