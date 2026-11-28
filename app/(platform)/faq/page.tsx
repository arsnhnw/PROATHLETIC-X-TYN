import type { Metadata } from "next";
import { InfoPage } from "@/components/platform/InfoPage";

export const metadata: Metadata = { title: "FAQ — TYN × PROATHLETIC" };

const QA: [string, string][] = [
  ["Can I buy TYN and PROATHLETIC in one order?", "Yes. The bag is shared between both stores — switch brands at any time and check out once."],
  ["How do TYN sizes fit?", "TYN tees are cut oversized with a dropped shoulder. For a classic fit, take one size down. Every product page has a size guide."],
  ["How do PROATHLETIC sizes fit?", "Athletic fit, true to size. Compression pieces (leggings, bras) sit close to the body — size down for a tighter feel."],
  ["Which payment methods do you accept?", "Pay on delivery (cash or card to the courier) and bank transfer. Online card payment appears at checkout once enabled for the store."],
  ["When will my order arrive?", "Almaty and Astana in 1–2 working days, the rest of Kazakhstan in 2–5 working days."],
  ["What do the TYN names mean?", "They are Kazakh words: TYNYSHTYQ — silence, TEPE-TEŇDIK — balance, TEREŇ — deep, ASYQPA — don't rush, ERKIN — free, DALA — steppe."],
  ["How do I care for my pieces?", "Wash cold and inside out, do not tumble dry. Iron prints on the reverse side."],
  ["Do you restock limited drops?", "No. PROATHLETIC limited drops such as NEON PROTOCOL are made once."],
];

export default function Page() {
  return (
    <InfoPage eyebrow="Help" title="Frequently asked questions" intro="Quick answers about orders, sizing and both brands.">
      {QA.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </InfoPage>
  );
}
