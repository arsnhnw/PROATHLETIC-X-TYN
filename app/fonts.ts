import { Archivo, Barlow_Condensed, Cormorant_Garamond, Inter, Manrope } from "next/font/google";

/* TYN — extended grotesk (echoes the TYN wordmark) + humanist body + editorial serif */
export const tynDisplay = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-tyn-display", display: "swap" });
export const tynBody = Manrope({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-tyn-body", display: "swap" });
export const tynSerif = Cormorant_Garamond({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-tyn-serif", display: "swap" });

/* PROATHLETIC — condensed athletic display + neutral technical body */
export const paDisplay = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700", "800", "900"], style: ["normal", "italic"], variable: "--font-pa-display", display: "swap" });
export const paBody = Inter({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-pa-body", display: "swap" });

/* Platform (landing, checkout) & admin */
export const platformBody = Inter({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], variable: "--font-platform", display: "swap" });
