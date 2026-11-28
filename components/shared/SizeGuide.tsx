"use client";

import { useCallback } from "react";
import { useEscape, useLockBody } from "@/lib/hooks";
import { cx, type Styles } from "./types";

const APPAREL = [
  ["XS", "86–90", "70–74", "164–170"],
  ["S", "90–96", "74–80", "168–174"],
  ["M", "96–102", "80–86", "172–178"],
  ["L", "102–108", "86–92", "176–182"],
  ["XL", "108–114", "92–98", "180–186"],
  ["XXL", "114–120", "98–104", "184–190"],
];
const GLOVES = [
  ["10 OZ", "< 55 kg", "Bag work, pads, lighter athletes"],
  ["12 OZ", "55–70 kg", "Bag work and light sparring"],
  ["14 OZ", "70–85 kg", "Sparring"],
  ["16 OZ", "> 85 kg", "Sparring, heavier athletes"],
];

export function SizeGuide({ open, onClose, styles: s, kind = "apparel", fitNote }: { open: boolean; onClose: () => void; styles: Styles; kind?: "apparel" | "gloves" | "one"; fitNote?: string }) {
  const close = useCallback(() => onClose(), [onClose]);
  useLockBody(open);
  useEscape(close, open);
  return (
    <div className={cx(s.modalRoot, open && s.modalOpen)} aria-hidden={!open}>
      <div className={s.modalOverlay} onClick={close} />
      <div className={s.modal} role="dialog" aria-modal="true" aria-label="Size guide">
        <div className={s.modalHead}>
          <h2>Size guide</h2>
          <button type="button" onClick={close} aria-label="Close size guide">✕</button>
        </div>
        {kind === "gloves" ? (
          <table className={s.sizeTable}>
            <thead><tr><th>Weight</th><th>Body weight</th><th>Use</th></tr></thead>
            <tbody>{GLOVES.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
          </table>
        ) : kind === "one" ? (
          <p>One size, adjustable fit.</p>
        ) : (
          <>
            <table className={s.sizeTable}>
              <thead><tr><th>Size</th><th>Chest, cm</th><th>Waist, cm</th><th>Height, cm</th></tr></thead>
              <tbody>{APPAREL.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
            </table>
            <p className={s.sizeNote}>{fitNote ?? "Measure around the fullest part of the chest. Between sizes? Size up for a relaxed fit."}</p>
          </>
        )}
      </div>
    </div>
  );
}
