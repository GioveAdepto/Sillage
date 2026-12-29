/* «Ora per ora» (scheda, scelta dell'utente del 29/12): che cosa si sente di un profumo a una certa ora.
   È una STIMA: vere sono solo le note e la durata; il passaggio da testa a cuore a fondo ha la stessa forma per tutti,
   stirata sulla durata del profumo. Niente React: solo conti. */
import type { Profumo } from "../tipi";
import { piramide } from "../profumo";
import { famigliaNota, type Famiglia } from "../note";

export type Livello = "Testa" | "Cuore" | "Fondo";
const LIVELLI: Livello[] = ["Testa", "Cuore", "Fondo"];
export interface Piano {
  livello: Livello;
  note: string[];
}

/** I piani di un profumo, dalla testa al fondo; null se non si può stimare (note senza livello, o durata ignota). */
export function pianiDi(p: Profumo): Piano[] | null {
  const piani = piramide(p)
    .filter((r): r is { livello: Livello; note: string } => LIVELLI.includes(r.livello as Livello))
    .map((r) => ({ livello: r.livello, note: r.note.split(",").map((n) => n.trim()).filter(Boolean) }))
    .filter((r) => r.note.length)
    .sort((a, b) => LIVELLI.indexOf(a.livello) - LIVELLI.indexOf(b.livello));
  return p.longevita && +p.longevita > 0 && piani.length > 1 ? piani : null;
}

/** Da 0 a 1 tra `a` e `b`, dolcemente. */
const sale = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Quanto pesa ogni piano `t` ore dopo averlo messo, su `durata` ore: la somma fa 1. */
export function pesi(piani: Piano[], t: number, durata: number): number[] {
  const forma: Record<Livello, number> = {
    Testa: 1 - sale(0.2, 1.4, t),
    Cuore: sale(0, 0.9, t) * (1 - sale(0.36 * durata, 0.68 * durata, t)),
    Fondo: 0.1 * sale(0, 1, t) + sale(0.2 * durata, 0.62 * durata, t)
  };
  const v = piani.map((x) => forma[x.livello]);
  const s = v.reduce((a, b) => a + b, 0);
  // senza un piano (es. solo testa e cuore) in un certo punto può non restare niente: tiene l'ultimo
  return s > 0.001 ? v.map((x) => x / s) : v.map((_, i) => (i === v.length - 1 ? 1 : 0));
}

/** Che cosa dire a una certa ora: il piano che si sente di più, e quello che arriva o se ne va, se si fa notare. */
export function siSente(piani: Piano[], t: number, durata: number) {
  const q = pesi(piani, t, durata);
  const i = q.indexOf(Math.max(...q));
  const altri = q.map((peso, j) => ({ j, peso })).filter((x) => x.j !== i && x.peso >= 0.22).sort((a, b) => b.peso - a.peso);
  const altro = altri[0]?.j;
  return {
    svanisce: t >= durata - 0.25,
    piu: piani[i],
    altro: altro == null ? null : { ...piani[altro], arriva: altro > i }
  };
}

export interface Fascia {
  livello: Livello;
  famiglia: Famiglia | null;
  /** il disegno, in un riquadro 100 × 100 da tirare alla misura voluta */
  d: string;
}
/** Le fasce colorate: in ogni punto riempiono tutta l'altezza, testa in alto e fondo in basso; dentro un piano, una per
    famiglia di note, alta quanto le sue note. */
export function fasce(piani: Piano[], durata: number, passi = 48): Fascia[] {
  const strati = piani.flatMap((x, i) => {
    const quante = new Map<Famiglia | null, number>();
    x.note.forEach((n) => quante.set(famigliaNota(n), (quante.get(famigliaNota(n)) ?? 0) + 1));
    return [...quante].map(([famiglia, n]) => ({ i, livello: x.livello, famiglia, parte: n / x.note.length }));
  });
  const sopra: string[][] = strati.map(() => []),
    sotto: string[][] = strati.map(() => []);
  for (let k = 0; k <= passi; k++) {
    const x = ((k / passi) * 100).toFixed(2),
      q = pesi(piani, (k / passi) * durata, durata);
    let y = 0;
    strati.forEach((s, j) => {
      sopra[j].push(`${x} ${y.toFixed(2)}`);
      y += q[s.i] * s.parte * 100;
      sotto[j].push(`${x} ${y.toFixed(2)}`);
    });
  }
  return strati.map((s, j) => ({ livello: s.livello, famiglia: s.famiglia, d: `M${sopra[j].join("L")}L${sotto[j].reverse().join("L")}Z` }));
}

/** «appena messo», «dopo mezz'ora», «dopo 3 ore e un quarto». */
export function dopoQuanto(t: number): string {
  const quarti = Math.round(t * 4),
    h = Math.floor(quarti / 4),
    r = quarti % 4;
  if (!quarti) return "appena messo";
  const resto = ["", "un quarto d'ora", "mezz'ora", "tre quarti d'ora"][r];
  if (!h) return "dopo " + resto;
  return `dopo ${h === 1 ? "un'ora" : h + " ore"}${r ? " e " + ["", "un quarto", "mezza", "tre quarti"][r] : ""}`;
}
