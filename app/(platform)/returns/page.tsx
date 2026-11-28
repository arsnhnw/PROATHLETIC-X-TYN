import type { Metadata } from "next";
import { InfoPage } from "@/components/platform/InfoPage";

export const metadata: Metadata = { title: "Returns & refunds — TYN × PROATHLETIC" };

export default function Page() {
  return (
    <InfoPage eyebrow="Help" title="Returns & refunds" intro="Changed your mind? Return unworn items with tags attached.">
      <h2>Return windows</h2>
      <ul>
        <li><b>TYN</b> — 14 days from delivery.</li>
        <li><b>PROATHLETIC</b> — 30 days from delivery for unworn kit.</li>
      </ul>
      <h2>How to return</h2>
      <ol>
        <li>Email us your order number and the items you want to return.</li>
        <li>We send you a return label or arrange courier pick-up in Almaty and Astana.</li>
        <li>Once the parcel is checked (2–3 working days) we issue your refund.</li>
      </ol>
      <h2>Refunds</h2>
      <p>Card payments are refunded to the original card within 5–10 working days. Cash-on-delivery and bank-transfer orders are refunded by bank transfer.</p>
      <h2>Not returnable</h2>
      <p>Worn or washed items, items without tags, underwear-style pieces (sports bras, leggings) with broken hygiene seals, and final-sale items.</p>
      <h2>Exchanges</h2>
      <p>Need another size? We exchange once for free while stock lasts.</p>
    </InfoPage>
  );
}
