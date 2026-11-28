import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import type { Catalog, StoreSettings } from "@/lib/types";
import s from "@/styles/proathletic/pages.module.css";

function Head({ label, title, intro }: { label: string; title: string; intro?: string }) {
  return (
    <header className={s.head}>
      <div className="pa-container">
        <p className="pa-label">{label}</p>
        <h1 className={cx("pa-display", s.title)}>{title}</h1>
        {intro && <p className={s.intro}>{intro}</p>}
      </div>
    </header>
  );
}

export function PaCollectionsIndex({ catalog }: { catalog: Catalog }) {
  return (
    <div className={s.page}>
      <Head label="Sports" title="Pick your discipline" intro="Every collection is built around a sport and what it demands from your kit." />
      <div className={cx("pa-container", s.list)}>
        {catalog.collections.length === 0 && <p className={s.empty}>No collections published yet.</p>}
        {catalog.collections.map((c, i) => (
          <Link key={c.id} href={`/proathletic/collections/${c.slug}/`} className={cx(s.row, c.slug === "neon-protocol" && s.rowHot)}>
            <span className={s.num}>0{i + 1}</span>
            <div className={s.rowText}>
              <h2 className="pa-display">{c.name}</h2>
              <p className="pa-label">{c.subtitle} · {catalog.products.filter((p) => p.collections.includes(c.slug)).length} products</p>
              <p className={s.desc}>{c.description}</p>
            </div>
            <div className={s.rowImg}><Img src={c.image_url} alt={c.name} /></div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PaAbout() {
  const pillars = [
    ["01", "Engineered", "Every fabric is chosen for a job: stretch for range, mesh for heat, ripstop for weather. If it doesn't help you perform, it isn't on the garment."],
    ["02", "Tested", "Prototypes are worn through real camps, long runs and heavy blocks by athletes in Almaty before they reach the shop."],
    ["03", "Honest", "Clear specs, clear sizing, clear prices. No hype — just kit that works session after session."],
  ];
  return (
    <div className={s.page}>
      <Head label="About PROATHLETIC" title="Train with intent" intro="PROATHLETIC is a performance apparel label from Almaty for athletes who show up, put the work in and expect their kit to keep up." />
      <section className={cx("pa-container", s.pillars)}>
        {pillars.map(([n, t, d]) => (
          <article key={n}>
            <span className={s.num}>{n}</span>
            <h2 className="pa-display">{t}</h2>
            <p>{d}</p>
          </article>
        ))}
      </section>
      <section className={cx("pa-container", s.visual)}>
        <Img src="/media/pa/campaign-hero.svg" alt="PROATHLETIC Fight Camp campaign" />
        <div>
          <p className="pa-label">Sister brand</p>
          <h2 className="pa-display">Part of TYN × PROATHLETIC</h2>
          <p>PROATHLETIC shares a home with TYN, the Almaty streetwear label rooted in Kazakh heritage. One bag, one checkout, two very different wardrobes.</p>
          <div className={s.btns}>
            <Link href="/proathletic/shop/" className="pa-btn">Shop PROATHLETIC</Link>
            <Link href="/tyn/" className="pa-btn pa-btn--outline">Visit TYN</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function PaContact({ settings }: { settings: StoreSettings }) {
  return (
    <div className={s.page}>
      <Head label="Support" title="Contact the team" intro="Order help, sizing advice, team and club orders. We reply within one working day." />
      <section className={cx("pa-container", s.contact)}>
        <dl className={s.info}>
          <div><dt>Email</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>
          <div><dt>Phone</dt><dd>{settings.phone}</dd></div>
          <div><dt>Base</dt><dd>{settings.address}</dd></div>
          <div><dt>Instagram</dt><dd><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">{INSTAGRAM_HANDLE}</a></dd></div>
          <div><dt>Hours</dt><dd>Mon–Fri 10:00–19:00</dd></div>
        </dl>
        <ContactForm brand="proathletic" styles={s} />
      </section>
    </div>
  );
}
