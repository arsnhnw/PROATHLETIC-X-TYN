"use client";

import { assetUrl } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import type { Partner } from "@/lib/types";

export interface PartnersStyles {
  list?: string;
  item?: string;
  logoBox?: string;
  logo?: string;
  name?: string;
  tag?: string;
}

/**
 * Partner logos. Every logo sits in a box of identical size and is scaled to fit
 * (object-fit: contain), so SVG, PNG, JPG and WebP marks of any proportion line up.
 * Placeholder entries are visibly labelled so they never read as real partnerships.
 */
export function PartnersStrip({ partners, styles: st }: { partners: Partner[]; styles: PartnersStyles }) {
  const { t } = useI18n();
  if (partners.length === 0) return null;

  const tile = (p: Partner) => {
    const body = (
      <>
        <span className={st.logoBox}>
          {p.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={assetUrl(p.logo_url)} alt={p.name} className={st.logo} loading="lazy" decoding="async" />
          ) : (
            <span className={st.name}>{p.name}</span>
          )}
        </span>
        {p.is_placeholder && <span className={st.tag}>{t("partners.placeholder")}</span>}
      </>
    );
    return (
      <li key={p.id} className={st.item}>
        {p.website_url ? (
          <a href={p.website_url} target="_blank" rel="noopener noreferrer" aria-label={t("partners.visit", { name: p.name })}>
            {body}
          </a>
        ) : (
          <div>{body}</div>
        )}
      </li>
    );
  };

  return <ul className={st.list}>{partners.map(tile)}</ul>;
}
