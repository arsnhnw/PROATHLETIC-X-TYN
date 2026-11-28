import Link from "next/link";
import { PaLogo } from "@/components/proathletic/Logo";
import { TynLogo } from "@/components/tyn/Logo";
import { OrnamentBand, Shanyraq } from "@/components/tyn/Ornaments";
import { Img } from "@/components/shared/Img";
import { INSTAGRAM_URL } from "@/lib/config";
import s from "@/styles/shared/landing.module.css";

/** Platform entry: two doors, two worlds. Each half carries its own brand language. */
export function Landing() {
  return (
    <main className={s.root}>
      <h1 className="sr-only">TYN × PROATHLETIC</h1>
      <Link href="/tyn/" className={`${s.half} ${s.tyn}`}>
        <Img src="/media/tyn/graphic-social-club-model.jpg" alt="" className={s.bg} priority />
        <div className={s.tynContent}>
          <Shanyraq className={s.seal} />
          <TynLogo className={s.tynLogo} />
          <p className={s.tynKz}>Kazakh heritage × modern streetwear</p>
          <span className={s.tynCta}>Enter TYN →</span>
        </div>
        <OrnamentBand className={s.tynBand} height={22} />
      </Link>
      <Link href="/proathletic/" className={`${s.half} ${s.pa}`}>
        <Img src="/media/pa/campaign-hero.svg" alt="" className={s.bg} priority />
        <div className={s.paContent}>
          <PaLogo className={s.paLogo} />
          <p className={s.paTag}>Performance apparel · Train with intent</p>
          <span className={s.paCta}>Enter PROATHLETIC →</span>
        </div>
      </Link>
      <footer className={s.foot}>
        <span>One bag · one checkout · two brands</span>
        <nav>
          <Link href="/shipping/">Shipping</Link>
          <Link href="/returns/">Returns</Link>
          <Link href="/faq/">FAQ</Link>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram</a>
        </nav>
      </footer>
    </main>
  );
}
