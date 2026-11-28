import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CartProvider } from "@/lib/cart/CartContext";
import { LanguageProvider } from "@/lib/i18n";
import "@/styles/shared/base.css";
import "./fonts";

export const metadata: Metadata = {
  title: { default: "TYN × PROATHLETIC", template: "%s" },
  description: "Two brands, one home. TYN — Kazakh heritage streetwear. PROATHLETIC — performance sportswear. Designed in Almaty.",
  openGraph: { siteName: "TYN × PROATHLETIC", type: "website" },
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/favicon.svg` },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#111111" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <LanguageProvider>
          <CartProvider>{children}</CartProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
