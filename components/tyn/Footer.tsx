import Link from "next/link";
import { NewsletterForm } from "@/components/shared/NewsletterForm";
import { INSTAGRAM_URL } from "@/lib/config";
import type { Category, Collection, StoreSettings } from "@/lib/types";
import { TynLogo } from "./Logo";
import { OrnamentBand, Shanyraq } from "./Ornaments";
import s from "@/styles/tyn/footer.module.css";

export function TynFooter({ categories, collections, settings }: { categories: Category[]; collections: Collection[]; settings: StoreSettings }) {
  return (
    <footer className={s.footer}>
      <OrnamentBand className={s.band} height={26} />
      <div className={s.top}>
        <div className={s.newsletter}>
          <p className="tyn-eyebrow" style={{ color: "var(--tyn-gold-soft)" }}>Хабарлама · Newsletter</p>
          <h2 className={s.newsTitle}>Join the TYN circle</h2>
          <p className={s.newsText}>New drops, stories from the steppe and early access. No noise — tynyshtyq.</p>
          <NewsletterForm brand="tyn" styles={s} button="Join" />
        </div>
        <nav className={s.cols} aria-label="Footer">
          <div>
            <p className={s.head}>Shop</p>
            <Link href="/tyn/shop/">All products</Link>
            <Link href="/tyn/new-arrivals/">New in</Link>
            <Link href="/tyn/best-sellers/">Best sellers</Link>
            {categories.slice(0, 4).map((c) => <Link key={c.id} href={`/tyn/categories/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <div>
            <p className={s.head}>Collections</p>
            {collections.map((c) => <Link key={c.id} href={`/tyn/collections/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <div>
            <p className={s.head}>Help</p>
            <Link href="/shipping/">Shipping</Link>
            <Link href="/returns/">Returns & refunds</Link>
            <Link href="/faq/">FAQ</Link>
            <Link href="/tyn/contact/">Contact</Link>
            <Link href="/cart/">Your bag</Link>
          </div>
          <div>
            <p className={s.head}>TYN</p>
            <Link href="/tyn/about/">Our story</Link>
            <Link href="/tyn/concept/">Concept book</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
            <Link href="/proathletic/">PROATHLETIC →</Link>
          </div>
        </nav>
      </div>
      <div className={s.brandRow}>
        <TynLogo className={s.bigLogo} />
        <Shanyraq className={s.seal} />
      </div>
      <div className={s.bottom}>
        <span>© {new Date().getFullYear()} TYN · {settings.address ?? "Almaty, Kazakhstan"}</span>
        <span>{settings.contact_email} · {settings.phone}</span>
        <span>Prices in ₸ {settings.tax_included ? "incl. VAT" : "excl. VAT"}</span>
      </div>
    </footer>
  );
}
