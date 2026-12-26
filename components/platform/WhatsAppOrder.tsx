"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart/CartContext";
import { isSupabaseConfigured } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { buildCartMessage, requestNumber, saveWhatsAppRequest, siteWhatsAppNumber, whatsappUrl } from "@/lib/whatsapp";
import { useSite } from "./SiteContext";
import { WhatsAppIcon } from "./WhatsAppIcon";
import s from "@/styles/store/whatsapp.module.css";

const TOKEN = "tp-wa-request";

/**
 * One id per bag: pressing the button again after editing the bag updates the
 * same request in the admin panel. A new id starts once the bag has been emptied.
 */
function useRequestToken(empty: boolean) {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    try {
      if (empty) {
        localStorage.removeItem(TOKEN);
        setToken(null);
        return;
      }
      let v = localStorage.getItem(TOKEN);
      if (!v) localStorage.setItem(TOKEN, (v = crypto.randomUUID()));
      setToken(v);
    } catch {
      setToken(empty || !crypto.randomUUID ? null : crypto.randomUUID());
    }
  }, [empty]);
  return token;
}

/** ORDER VIA WHATSAPP: a real wa.me link with the order written out. The bag is kept. */
export function WhatsAppOrder({ name = "", phone = "" }: { name?: string; phone?: string }) {
  const cart = useCart();
  const site = useSite();
  const { t, lang } = useI18n();
  const token = useRequestToken(cart.ready && cart.items.length === 0);
  const number = siteWhatsAppNumber(site);
  if (!cart.ready || cart.items.length === 0) return null;

  if (!number)
    return (
      <div className={s.box}>
        <button type="button" className={s.btn} disabled><WhatsAppIcon className={s.icon} /> {t("order.button")}</button>
        <p className={s.note}>{t("order.noNumber")}</p>
      </div>
    );

  // the request can only be looked up in /admin when the database is there to save it
  const saved = isSupabaseConfigured && !site.legacy ? token : null;
  const href = whatsappUrl(number, buildCartMessage(cart.items, lang, { ref: saved && requestNumber(saved), name, phone }));
  return (
    <div className={s.box}>
      <a href={href} target="_blank" rel="noopener noreferrer" className={s.btn} onClick={() => saved && saveWhatsAppRequest(saved, cart.items, { name, phone })}>
        <WhatsAppIcon className={s.icon} /> {t("order.button")}
      </a>
      <p className={s.note}>{t("order.note")}</p>
    </div>
  );
}
