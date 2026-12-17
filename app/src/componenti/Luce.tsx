import { useEffect } from "react";
import { useMeteo } from "../meteo-contesto";
import { piove, type Meteo } from "../meteo";

/* La luce della boutique (Boutique di vetro, tappa 6): il faretto, l'alone del piedistallo, il bordo della boccetta
   e il vapore prendono il colore dell'ora; con la pioggia la luce si fa grigia e l'aura perde colore, di notte un
   velo scuro abbassa l'aura. Variabili su <html>: --luce-rgb, --luce-forza, --aura-sat, --aura-buio; e
   data-luce="mattina|pomeriggio|sera|notte" (più data-pioggia) per chi vuole altro. Si ricalcola ogni cinque minuti
   (l'«ora» del meteo) e quando cambia il meteo. */
export type Fascia = "mattina" | "pomeriggio" | "sera" | "notte";

const LUCI: Record<Fascia, { rgb: [number, number, number]; forza: number; sat: number; buio: number; vapore: [number, number, number] }> = {
  mattina: { rgb: [226, 236, 255], forza: 0.75, sat: 0.85, buio: 0, vapore: [0.9, 0.95, 1] },
  pomeriggio: { rgb: [255, 240, 214], forza: 0.72, sat: 1, buio: 0, vapore: [1, 0.97, 0.92] },
  sera: { rgb: [255, 196, 130], forza: 0.9, sat: 1.15, buio: 0, vapore: [1, 0.84, 0.66] },
  notte: { rgb: [255, 170, 110], forza: 0.55, sat: 0.9, buio: 0.22, vapore: [0.86, 0.74, 0.62] }
};
const GRIGIO: [number, number, number] = [200, 208, 222];
const VAPORE_GRIGIO: [number, number, number] = [0.84, 0.88, 0.94];

export const fasciaDi = (h: number): Fascia => (h >= 5 && h < 11 ? "mattina" : h >= 11 && h < 17 ? "pomeriggio" : h >= 17 && h < 22 ? "sera" : "notte");

/** La luce di adesso: colore del faretto, forza, saturazione e velo dell'aura, tinta del vapore (0–1). */
export function luceDi(ora: Date, meteo: Meteo | null) {
  const fascia = fasciaDi(ora.getHours());
  const b = LUCI[fascia];
  // il meteo conta solo se è recente (tre ore, come Consigliami)
  const pioggia = !!meteo && Date.now() - meteo.quando < 3 * 3600e3 && piove(meteo);
  const mix = <T extends number[]>(a: T, g: T, k: number) => a.map((c, i) => c * (1 - k) + g[i] * k) as T;
  return {
    fascia,
    pioggia,
    rgb: pioggia ? mix(b.rgb, GRIGIO, 0.65).map(Math.round) : b.rgb,
    forza: b.forza * (pioggia ? 0.65 : 1),
    sat: b.sat * (pioggia ? 0.45 : 1),
    buio: b.buio + (pioggia ? 0.1 : 0),
    vapore: pioggia ? mix(b.vapore, VAPORE_GRIGIO, 0.6) : b.vapore
  };
}

/** La tinta del vapore per l'ora: la legge Vapore.tsx senza rifare i conti. */
export const tintaVapore = () => {
  const v = document.documentElement.dataset.vapore;
  return v ? (v.split(",").map(Number) as [number, number, number]) : LUCI.pomeriggio.vapore;
};

export function useLuce() {
  const { meteo, ora } = useMeteo();
  useEffect(() => {
    const l = luceDi(new Date(ora), meteo);
    const r = document.documentElement;
    r.style.setProperty("--luce-rgb", l.rgb.join(", "));
    r.style.setProperty("--luce-forza", String(l.forza));
    r.style.setProperty("--aura-sat", String(l.sat));
    r.style.setProperty("--aura-buio", String(l.buio));
    r.dataset.luce = l.fascia;
    r.dataset.vapore = l.vapore.map((x) => x.toFixed(3)).join(",");
    if (l.pioggia) r.dataset.pioggia = "";
    else delete r.dataset.pioggia;
  }, [meteo, ora]);
}
