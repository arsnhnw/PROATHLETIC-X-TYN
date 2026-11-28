import Link from "next/link";
import type { ReactNode } from "react";
import s from "@/styles/shared/commerce.module.css";

export function InfoPage({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <article className={s.info}>
      <p className={s.eyebrow}>{eyebrow}</p>
      <h1 className={s.h1}>{title}</h1>
      <p className={s.lead}>{intro}</p>
      <div className={s.prose}>{children}</div>
      <nav className={s.infoNav}>
        <Link href="/shipping/">Shipping</Link>
        <Link href="/returns/">Returns & refunds</Link>
        <Link href="/faq/">FAQ</Link>
        <Link href="/tyn/contact/">Contact TYN</Link>
        <Link href="/proathletic/contact/">Contact PROATHLETIC</Link>
      </nav>
    </article>
  );
}
