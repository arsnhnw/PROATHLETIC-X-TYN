import Link from "next/link";
import { ContactForm } from "@/components/shared/ContactForm";
import { Img } from "@/components/shared/Img";
import { cx } from "@/components/shared/types";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/config";
import type { Catalog, StoreSettings } from "@/lib/types";
import { TynLogo } from "./Logo";
import { CornerHorn, OrnamentBand, OrnamentDivider, QoshqarMuiz, Shanyraq, TumarBorder } from "./Ornaments";
import s from "@/styles/tyn/pages.module.css";

const MEANINGS: Record<string, string> = {
  belgi: "белгі — sign",
  kundelikti: "күнделікті — everyday",
  qurylym: "құрылым — structure",
  asyqpa: "асықпа — don't rush",
  dala: "дала — steppe",
};

function PageHead({ kz, title, intro }: { kz: string; title: string; intro?: string }) {
  return (
    <header className={s.head}>
      <div className="tyn-container">
        <p className={s.kz}>{kz}</p>
        <h1 className={cx("tyn-display", s.title)}>{title}</h1>
        {intro && <p className={s.intro}>{intro}</p>}
      </div>
      <OrnamentBand className={s.band} height={16} />
    </header>
  );
}

export function TynCollectionsIndex({ catalog }: { catalog: Catalog }) {
  return (
    <div className={s.page}>
      <PageHead kz="Коллекциялар" title="Collections" intro="Five lines, one language. Each collection takes its name from a Kazakh word." />
      <div className={cx("tyn-container", s.collections)}>
        {catalog.collections.length === 0 && <p className={s.emptyText}>No collections are published yet.</p>}
        {catalog.collections.map((c, i) => {
          const count = catalog.products.filter((p) => p.collections.includes(c.slug)).length;
          return (
            <Link key={c.id} href={`/tyn/collections/${c.slug}/`} className={cx(s.colRow, i % 2 === 1 && s.colRowAlt)}>
              <div className={s.colMedia}><Img src={c.image_url} alt={c.name} /></div>
              <div className={s.colBody}>
                <span className={s.colNum}>0{i + 1} / 0{catalog.collections.length}</span>
                <p className={s.kz}>{MEANINGS[c.slug] ?? c.subtitle}</p>
                <h2 className="tyn-display">{c.name}</h2>
                <p className={s.colSub}>{c.subtitle} · {count} pieces</p>
                <p className={s.colDesc}>{c.description}</p>
                <span className="tyn-link">Explore {c.name}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function TynAbout() {
  const motifs = [
    { icon: <QoshqarMuiz className={s.motifIcon} />, name: "Қошқар мүйіз", latin: "Qoshqar müiz", meaning: "The ram's horn — the most widespread Kazakh motif. A wish for prosperity, strength and abundance. It is TYN's signature mark and runs along our borders and dividers." },
    { icon: <Shanyraq className={s.motifIcon} />, name: "Шаңырақ", latin: "Shaňyraq", meaning: "The crown of the yurt, passed down through generations. Home, family and continuity. We use it as a seal — on our footer, packaging and the story behind the brand." },
    { icon: <TumarBorder className={s.motifStrip} />, name: "Тұмарша", latin: "Tumarsha", meaning: "The triangular amulet worn for protection. Its repeating triangles form the thin borders that frame our sections." },
  ];
  return (
    <div className={s.page}>
      <PageHead kz="Біз туралы · About" title="Kazakh heritage × modern streetwear" />
      <section className={cx("tyn-container", s.split)}>
        <div className={s.lead}>
          <TynLogo className={s.aboutLogo} />
          <p className="tyn-serif">Тың — fresh, untouched ground, like the open steppe at first light.</p>
        </div>
        <div className={s.prose}>
          <p>TYN was born in Almaty from a simple idea: the clothes we wear every day can carry the language we grew up with. Not as a souvenir, not as a costume — as part of how a modern Kazakh person moves through the city.</p>
          <p>Every collection takes its name from a Kazakh word. <b>BELGI</b> — a sign. <b>KÜNDELIKTI</b> — everyday. <b>QURYLYM</b> — structure. <b>ASYQPA</b> — don&apos;t rush. Our graphics put words like <i>tynyshtyq</i> (silence), <i>tepe-teňdik</i> (balance) and <i>tereň</i> (depth) onto heavyweight cotton, written in the new Latin Kazakh alphabet.</p>
          <p>We work with oversized, relaxed silhouettes, garment-washed colours taken from the steppe — soil, khaki, stone, felt-cream and the turquoise of the sky — and details drawn from Kazakh ornament: the ram&apos;s horn, the shaňyraq and the tumar.</p>
          <p>Designed in Almaty. Made for the world.</p>
        </div>
      </section>

      <section className={s.motifs}>
        <div className="tyn-container">
          <OrnamentDivider className={s.divider} label="Ою-өрнек · Our ornaments" />
          <div className={s.motifGrid}>
            {motifs.map((m) => (
              <article key={m.latin} className={s.motif}>
                <div className={s.motifArt}>{m.icon}</div>
                <h2>{m.name}</h2>
                <p className={s.motifLatin}>{m.latin}</p>
                <p>{m.meaning}</p>
              </article>
            ))}
          </div>
          <p className={s.note}>We draw our ornaments as clean, modern line work and use them with their meaning — never as random decoration.</p>
        </div>
      </section>

      <section className={cx("tyn-container", s.figureRow)}>
        <figure className={s.framed}>
          <CornerHorn className={cx(s.corner, s.c1)} />
          <CornerHorn className={cx(s.corner, s.c4)} />
          <Img src="/media/tyn/sheet-graphic.jpg" alt="TYN BELGI graphic tee line sheet" />
          <figcaption>BELGI — the graphic tees, AW26</figcaption>
        </figure>
        <div className={s.numbers}>
          <div><b>240</b><span>gsm heavyweight jersey</span></div>
          <div><b>05</b><span>collections, five Kazakh words</span></div>
          <div><b>2024</b><span>founded in Almaty</span></div>
          <Link href="/tyn/concept/" className="tyn-btn tyn-btn--ghost">Open the concept book</Link>
        </div>
      </section>
    </div>
  );
}

export function TynContact({ settings }: { settings: StoreSettings }) {
  return (
    <div className={s.page}>
      <PageHead kz="Байланыс · Contact" title="Contact" intro="Questions about an order, sizing or collaborations? Write to us — we answer within one working day." />
      <section className={cx("tyn-container", s.contact)}>
        <div className={s.contactInfo}>
          <Shanyraq className={s.contactSeal} />
          <dl>
            <div><dt>Email</dt><dd><a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a></dd></div>
            <div><dt>Phone</dt><dd><a href={`tel:${(settings.phone ?? "").replace(/\s/g, "")}`}>{settings.phone}</a></dd></div>
            <div><dt>Studio</dt><dd>{settings.address}</dd></div>
            <div><dt>Instagram</dt><dd><a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">{INSTAGRAM_HANDLE}</a></dd></div>
            <div><dt>Hours</dt><dd>Mon–Fri, 10:00–19:00 (UTC+5)</dd></div>
          </dl>
          <p className={s.contactLinks}><Link href="/shipping/">Shipping</Link> · <Link href="/returns/">Returns</Link> · <Link href="/faq/">FAQ</Link></p>
        </div>
        <ContactForm brand="tyn" styles={s} />
      </section>
    </div>
  );
}

export function TynConcept() {
  const sheets = [
    { src: "/media/tyn/sheet-graphic.jpg", title: "03 · BELGI — graphic tees", text: "Six words, six tees: TYNYSHTYQ, TEPE-TEŇDIK, TEREŇ, OWN PACE, QUIET ENERGY, TYN SOCIAL CLUB. Front graphics, back prints and colourways.", href: "/tyn/collections/belgi/" },
    { src: "/media/tyn/sheet-basic.jpg", title: "01 · KÜNDELIKTI — basic line", text: "Seven fits — classic, relaxed, oversize, longline, heavyweight, raglan and cropped — with rib collar, minimal chest logo and the core colour palette.", href: "/tyn/collections/kundelikti/" },
    { src: "/media/tyn/sheet-construction.jpg", title: "02 · QURYLYM — construction line", text: "Modern utility, everyday wear, functional details: colour blocks, cargo pockets, contrast stitching, zips and collars.", href: "/tyn/collections/qurylym/" },
    { src: "/media/tyn/graphics-sheet.jpg", title: "04 · Graphic language", text: "QOZĞAL, ASYQPA, ERKIN, BÄRIBIR, ÖZ JOLYM, KÜLE BER… the words and marks that make up TYN's graphic world.", href: "/tyn/collections/asyqpa/" },
  ];
  return (
    <div className={s.page}>
      <PageHead kz="Концепция · AW26" title="Concept book" intro="The working sheets behind the AW26 TYN collection — palettes, fits, constructions and graphics." />
      <div className={cx("tyn-container", s.concept)}>
        {sheets.map((sh) => (
          <section key={sh.src} className={s.sheet}>
            <div className={s.sheetText}>
              <h2 className="tyn-display">{sh.title}</h2>
              <p>{sh.text}</p>
              <Link href={sh.href} className="tyn-link">Shop this line</Link>
            </div>
            <div className={s.sheetImg}>
              <Img src={sh.src} alt={sh.title} />
            </div>
          </section>
        ))}
        <section className={s.mascots}>
          <OrnamentDivider className={s.divider} label="Characters" />
          <div className={s.mascotGrid}>
            {[1, 2, 3].map((i) => <Img key={i} src={`/media/tyn/mascot-${i}.png`} alt={`TYN character illustration ${i}`} />)}
          </div>
        </section>
      </div>
    </div>
  );
}
