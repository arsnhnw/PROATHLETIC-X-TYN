import type { Metadata } from "next";
import { Landing } from "@/components/platform/Landing";
import { platformBody, paDisplay, tynDisplay, tynSerif } from "./fonts";
import "./tyn-fonts";
import "./pa-fonts";

export const metadata: Metadata = { title: "TYN × PROATHLETIC — Two brands. One home." };

export default function Page() {
  return (
    <div className={`${platformBody.variable} ${paDisplay.variable} ${tynDisplay.variable} ${tynSerif.variable}`}>
      <Landing />
    </div>
  );
}
