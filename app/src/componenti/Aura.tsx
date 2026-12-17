import { useEffect } from "react";
import { coloreAccordo } from "../note";
import type { Profumo } from "../tipi";

/* L'aura (Boutique di vetro, DESIGN.md): tre macchie di luce sfocate dietro le lastre di vetro, coi colori del
   profumo che si sta guardando. Senza profumo restano d'ottone. I colori sono quelli delle famiglie degli accordi
   (token.css, --fam-*), quindi seguono da soli il tema chiaro e scuro. */
const RIPIEGO: Record<string, string> = { verde: "erbe", blu: "mare", rosso: "ambra" };

/** Le tre famiglie degli accordi più forti (ripiego sul `colore` del profumo). */
export function famiglieDi(p: Profumo): [string, string, string] {
  const fam: string[] = [];
  for (const a of p.accordi ?? []) {
    const c = coloreAccordo(a);
    if (c && !fam.includes(c)) fam.push(c);
    if (fam.length === 3) break;
  }
  const r = RIPIEGO[p.colore ?? ""] ?? "legni";
  while (fam.length < 3) fam.push(fam.length ? (fam[0] === r ? "legni" : r) : r);
  return fam as [string, string, string];
}

export const auraDi = (p: Profumo) => famiglieDi(p).map((f) => `var(--fam-${f})`) as [string, string, string];

/** Il colore del profumo in rgb 0–1 (la sua prima famiglia, letta dai token del tema): lo usa il vapore. */
export function rgbDi(p: Profumo): [number, number, number] {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--fam-${famiglieDi(p)[0]}`).trim();
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v);
  return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0.8, 0.5, 0.24];
}

/* Mette l'aura del profumo finché la pagina è aperta; poi torna quella d'ottone. */
export function useAura(p: Profumo | null | undefined) {
  const chiave = p ? p.id : null;
  useEffect(() => {
    if (!p) return;
    const s = document.documentElement.style;
    auraDi(p).forEach((c, i) => s.setProperty(`--aura-${i + 1}`, c));
    return () => {
      for (let i = 1; i <= 3; i++) s.removeProperty(`--aura-${i}`);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiave]);
}

export default function Aura() {
  return (
    <div className="aura" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}
