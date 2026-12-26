"use client";

import { BrandVideo } from "@/components/shared/BrandVideo";
import { PartnersStrip } from "@/components/shared/PartnersStrip";
import { useSite } from "@/components/platform/SiteContext";
import { getAllPartners } from "@/lib/data/catalog";
import { useLive } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n";
import type { Catalog, Partner } from "@/lib/types";
import { StoreCatalog } from "./StoreCatalog";
import s from "@/styles/store/home.module.css";

/** The store on one page: video → catalogue → partners (contacts are in the footer). */
export function StoreHome({ store, partners: p0 }: { store: Catalog; partners: Partner[] }) {
  const site = useSite();
  const { t } = useI18n();
  const { data: partners } = useLive(p0, getAllPartners);
  return (
    <>
      <section className={s.hero} id="hero">
        <BrandVideo
          src={site.hero_video_url}
          mobileSrc={site.hero_mobile_video_url}
          poster={site.hero_poster_url}
          styles={{ root: s.film, poster: s.media, video: s.media, videoOn: s.mediaOn, controls: s.controls, ctrl: s.ctrl }}
          priority
          sound={false}
        />
        <h1 className={s.title}><span>TYN</span> <i>×</i> <span>PROATHLETIC</span></h1>
        <a href="#catalog" className={s.down} aria-label={t("nav.catalog")}><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg></a>
      </section>
      <StoreCatalog store={store} />
      {partners.length > 0 && (
        <section className={s.partners} id="partners" aria-labelledby="partners-title">
          <h2 id="partners-title">{t("partners.our")}</h2>
          <PartnersStrip partners={partners} styles={{ list: s.partnerList, item: s.partner, logoBox: s.partnerBox, logo: s.partnerLogo, name: s.partnerName, tag: s.partnerTag }} />
        </section>
      )}
    </>
  );
}
