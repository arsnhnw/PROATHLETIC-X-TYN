"use client";

import { assetUrl } from "@/lib/config";
import { loc, useI18n } from "@/lib/i18n";
import type { Partner } from "@/lib/types";
import { cx } from "./types";

export interface PartnersStyles {
  list?: string;
  marquee?: string;
  track?: string;
  item?: string;
  logoBox?: string;
  logo?: string;
  name?: string;
  desc?: string;
  tag?: string;
}

/** Above this many logos the strip becomes a slow, pausable carousel instead of a grid. */
const CAROUSEL_FROM = 7;

/**
 * Partner logos. Every logo sits in a box of identical size and is scaled to fit
 * (object-fit: contain), so SVG, PNG, JPG and WebP marks of any proportion line up.
 * Placeholder entries are visibly labelled so they never read as real partnerships.
 */
export function PartnersStrip({ partners, styles: st }: { partners: Partner[]; styles: PartnersStyles }) {
  const { t, lang } = useI18n();
  if (partners.length === 0) return null;

  const tile = (p: Partner, hidden = false) => {
    const desc = loc(p, "description", lang);
    const body = (
      <>
        <span className={st.logoBox}>
          {p.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={assetUrl(p.logo_url)} alt={hidden ? "" : p.name} className={st.logo} loading="lazy" decoding="async" />
          ) : (
            <span className={st.name}>{p.name}</span>
          )}
        </span>
        {p.is_placeholder && <span className={st.tag}>{t("partners.placeholder")}</span>}
        {desc && <span className={st.desc}>{desc}</span>}
      </>
    );
    return (
      <li key={`${p.id}${hidden ? "-dup" : ""}`} className={st.item} aria-hidden={hidden || undefined}>
        {p.website_url ? (
          <a href={p.website_url} target="_blank" rel="noopener noreferrer" aria-label={t("partners.visit", { name: p.name })} tabIndex={hidden ? -1 : undefined}>
            {body}
          </a>
        ) : (
          <div>{body}</div>
        )}
      </li>
    );
  };

  if (partners.length >= CAROUSEL_FROM) {
    return (
      <div className={st.marquee}>
        <ul className={cx(st.list, st.track)}>
          {partners.map((p) => tile(p))}
          {partners.map((p) => tile(p, true))}
        </ul>
      </div>
    );
  }
  return <ul className={st.list} data-count={partners.length}>{partners.map((p) => tile(p))}</ul>;
}
