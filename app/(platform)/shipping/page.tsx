import type { Metadata } from "next";
import { InfoPage } from "@/components/platform/InfoPage";

export const metadata: Metadata = { title: "Shipping — TYN × PROATHLETIC", description: "Delivery times and costs across Kazakhstan." };

export default function Page() {
  return (
    <InfoPage eyebrow="Help" title="Shipping" intro="We ship TYN and PROATHLETIC orders together, from Almaty, across Kazakhstan.">
      <h2>Delivery times</h2>
      <table>
        <thead><tr><th>Destination</th><th>Time</th><th>Cost</th></tr></thead>
        <tbody>
          <tr><td>Almaty, Astana</td><td>1–2 working days</td><td>2 000 ₸</td></tr>
          <tr><td>Other cities in Kazakhstan</td><td>2–5 working days</td><td>2 000 ₸</td></tr>
          <tr><td>Any order over 30 000 ₸</td><td>—</td><td>Free</td></tr>
        </tbody>
      </table>
      <h2>Dispatch</h2>
      <p>Orders placed before 14:00 (Almaty time) on working days are dispatched the same day. You receive a tracking number by email once your parcel leaves the warehouse; it also appears on your order confirmation page.</p>
      <h2>One bag, two brands</h2>
      <p>TYN and PROATHLETIC items in the same order ship together in one parcel at one delivery price.</p>
      <h2>International</h2>
      <p>International shipping is not available yet. Contact us for wholesale and international enquiries.</p>
    </InfoPage>
  );
}
