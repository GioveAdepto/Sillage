import { useEffect } from "react";
import { coloreAccordo } from "../note";
import type { Profumo } from "../tipi";

/* L'aura (Boutique di vetro, DESIGN.md): tre macchie di luce sfocate dietro le lastre di vetro, coi colori del
   profumo che si sta guardando. Senza profumo restano d'ottone. I colori sono quelli delle famiglie degli accordi
   (token.css, --fam-*), quindi seguono da soli il tema chiaro e scuro. */
const RIPIEGO: Record<string, string> = { verde: "erbe", blu: "mare", rosso: "ambra" };

export function auraDi(p: Profumo): [string, string, string] {
  const fam: string[] = [];
  for (const a of p.accordi ?? []) {
    const c = coloreAccordo(a);
    if (c && !fam.includes(c)) fam.push(c);
    if (fam.length === 3) break;
  }
  const r = RIPIEGO[p.colore ?? ""] ?? "legni";
  while (fam.length < 3) fam.push(fam.length ? (fam[0] === r ? "legni" : r) : r);
  return fam.map((f) => `var(--fam-${f})`) as [string, string, string];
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
