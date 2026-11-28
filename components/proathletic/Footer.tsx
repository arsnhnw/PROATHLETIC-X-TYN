import Link from "next/link";
import { NewsletterForm } from "@/components/shared/NewsletterForm";
import { INSTAGRAM_URL } from "@/lib/config";
import type { Category, Collection, StoreSettings } from "@/lib/types";
import { PaLogo } from "./Logo";
import s from "@/styles/proathletic/footer.module.css";

export function PaFooter({ categories, collections, settings }: { categories: Category[]; collections: Collection[]; settings: StoreSettings }) {
  return (
    <footer className={s.footer}>
      {settings.sections.newsletter && (
        <section className={s.join}>
          <div className={s.joinInner}>
            <h2 className={s.joinTitle}>Join the team</h2>
            <div>
              <p className={s.joinText}>Drop alerts, training content and members-first access to limited releases.</p>
              <NewsletterForm brand="proathletic" styles={s} button="Sign up" placeholder="Your email" />
            </div>
          </div>
        </section>
      )}
      <div className={s.main}>
        <div className={s.brand}>
          <PaLogo />
          <p>Performance apparel for athletes who train with intent. Engineered in Almaty.</p>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={s.social}>Instagram ↗</a>
        </div>
        <nav className={s.cols} aria-label="Footer">
          <div>
            <p className={s.head}>Shop</p>
            <Link href="/proathletic/new-arrivals/">New arrivals</Link>
            <Link href="/proathletic/best-sellers/">Best sellers</Link>
            {categories.map((c) => <Link key={c.id} href={`/proathletic/categories/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <div>
            <p className={s.head}>Sports</p>
            {collections.map((c) => <Link key={c.id} href={`/proathletic/collections/${c.slug}/`}>{c.name}</Link>)}
          </div>
          <div>
            <p className={s.head}>Support</p>
            <Link href="/shipping/">Shipping</Link>
            <Link href="/returns/">Returns</Link>
            <Link href="/faq/">FAQ</Link>
            <Link href="/proathletic/contact/">Contact</Link>
          </div>
          <div>
            <p className={s.head}>Company</p>
            <Link href="/proathletic/about/">About</Link>
            <Link href="/tyn/">TYN ↗</Link>
            <Link href="/">TYN × PROATHLETIC</Link>
          </div>
        </nav>
      </div>
      <p className={s.giant} aria-hidden>PROATHLETIC</p>
      <div className={s.bottom}>
        <span>© {new Date().getFullYear()} PROATHLETIC · {settings.address}</span>
        <span>{settings.contact_email}</span>
        <span>All prices in ₸</span>
      </div>
    </footer>
  );
}
