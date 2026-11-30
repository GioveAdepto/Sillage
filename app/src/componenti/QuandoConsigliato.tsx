/* «Quando te lo consiglierei» (richiesta dell'utente del 30/11): per ogni mese e occasione, il posto di questo profumo
   nella classifica di Consigliami tra i tuoi. Col calendario, senza meteo: il 15 del mese, all'ora dell'occasione
   (ORA_PER_OCCASIONE). Lo stesso punteggio di Consigliami: qui non cambia niente, si guarda soltanto. */
import { useMemo } from "react";
import type { Profumo } from "../tipi";
import { OCCASIONI, ORA_PER_OCCASIONE, candidati, haStagioni, type Occasione } from "../consiglio";
import { voto } from "../profumo";

const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const MESI_LUNGHI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const NOME_OCC = Object.fromEntries(OCCASIONI) as Record<Occasione, string>;

interface Cella {
  /** il posto in classifica (1 = il primo consiglio); null se per quell'occasione non è tra i candidati */
  posto: number | null;
  fuoriStagione: boolean;
}
interface Migliore {
  posto: number;
  occ: Occasione;
  m: number;
}

/** I posti di un profumo, mese per mese e occasione per occasione, tra i profumi della sua vetrina. */
export function postiDi(p: Profumo, tutti: Profumo[], anno = new Date().getFullYear()) {
  return OCCASIONI.map(([occ]) => ({
    occ,
    celle: MESI.map((_, m): Cella => {
      const c = candidati(tutti, occ, new Date(anno, m, 15, ORA_PER_OCCASIONE[occ], 0));
      const i = c.findIndex((x) => x.p.id === p.id);
      return { posto: i < 0 ? null : i + 1, fuoriStagione: i >= 0 && c[i].contro.some((t) => t.includes("fuori stagione")) };
    })
  }));
}

/** «da ottobre a gennaio», «marzo», «marzo, luglio e ottobre» */
export function mesiInFila(ms: number[]) {
  if (!ms.length) return "";
  const gruppi: number[][] = [];
  for (const m of [...ms].sort((a, b) => a - b)) {
    const g = gruppi[gruppi.length - 1];
    if (g && g[g.length - 1] === m - 1) g.push(m);
    else gruppi.push([m]);
  }
  // dicembre e gennaio stanno vicini
  if (gruppi.length > 1 && gruppi[0][0] === 0 && gruppi[gruppi.length - 1][gruppi[gruppi.length - 1].length - 1] === 11)
    gruppi[0] = [...gruppi.pop()!, ...gruppi[0]];
  const parti = gruppi.map((g) => (g.length === 1 ? MESI_LUNGHI[g[0]] : `da ${MESI_LUNGHI[g[0]]} a ${MESI_LUNGHI[g[g.length - 1]]}`));
  return parti.length === 1 ? parti[0] : parti.slice(0, -1).join(", ") + " e " + parti[parti.length - 1];
}

const elenco = (v: string[]) => (v.length < 2 ? v.join("") : v.slice(0, -1).join(", ") + " e " + v[v.length - 1]);

export default function QuandoConsigliato({ p, tutti }: { p: Profumo; tutti: Profumo[] }) {
  const righe = useMemo(() => (haStagioni(p) ? postiDi(p, tutti) : null), [p, tutti]);
  if (!righe) return null;
  const totale = tutti.filter(haStagioni).length;

  // la riga sotto: dove entra tra i primi cinque, o il suo posto migliore, e che cosa lo tiene giù
  const top = righe
    .map((r) => ({ occ: r.occ, mesi: r.celle.flatMap((c, m) => (c.posto !== null && c.posto <= 5 ? [m] : [])) }))
    .filter((r) => r.mesi.length);
  let migliore: Migliore | null = null as Migliore | null;
  for (const r of righe)
    r.celle.forEach((c, m) => {
      if (c.posto !== null && (!migliore || c.posto < migliore.posto)) migliore = { posto: c.posto, occ: r.occ, m };
    });
  const esclusi = righe.filter((r) => r.celle.every((c) => c.posto === null)).map((r) => NOME_OCC[r.occ].toLowerCase());
  const mesiFuori = MESI.map((_, m) => m).filter((m) => righe.every((r) => r.celle[m].posto === null || r.celle[m].fuoriStagione));
  const voti = tutti.map((q) => q.rating).filter((v): v is number => !!v);
  const media = voti.length ? voti.reduce((a, b) => a + b, 0) / voti.length : null;
  const perche: string[] = [];
  if (mesiFuori.length && mesiFuori.length < 12) perche.push(`è fuori stagione ${mesiInFila(mesiFuori).replace(/^(?!da )/, "a ")}`);
  if (esclusi.length) perche.push(`non è tra i tuoi profumi per ${elenco(esclusi)}`);
  if (p.rating && media && p.rating < media - 0.05) perche.push(`il voto su Fragrantica (★ ${voto(p.rating)}) è sotto la media dei tuoi (★ ${voto(media)})`);

  let frase: string;
  if (top.length) frase = "Tra i primi cinque: " + top.map((t) => `${NOME_OCC[t.occ].toLowerCase()} ${mesiInFila(t.mesi).replace(/^(?!da )/, "a ")}`).join("; ") + ".";
  else if (migliore)
    frase = `Non arriva tra i primi cinque: al meglio ${migliore.posto}° (${NOME_OCC[migliore.occ].toLowerCase()}, a ${MESI_LUNGHI[migliore.m]}).`;
  else frase = "Per ora non te lo consiglierei in nessuna occasione.";

  return (
    <section className="sez quando-cons" aria-labelledby="t-quando">
      <div className="sez-testa">
        <h3 id="t-quando">Quando te lo consiglierei</h3>
        <i className="linea" />
        <span className="scala">posto su {totale}</span>
      </div>
      <div className="quando-griglia" role="table" aria-label="Il suo posto in Consigliami, mese per mese">
        <div className="qg-riga qg-mesi" role="row">
          <span role="columnheader" className="qg-occ" />
          {MESI.map((m) => (
            <span key={m} role="columnheader">
              {m.charAt(0).toUpperCase()}
            </span>
          ))}
        </div>
        {righe.map((r) => (
          <div key={r.occ} className="qg-riga" role="row">
            <span role="rowheader" className="qg-occ">
              {NOME_OCC[r.occ]}
            </span>
            {r.celle.map((c, m) => (
              <span
                key={m}
                role="cell"
                className={"qg-c" + (c.posto === null ? " no" : c.posto <= 5 ? " top" : c.posto <= 10 ? " vicino" : "")}
                aria-label={`${MESI_LUNGHI[m]}: ${c.posto === null ? "non per questa occasione" : c.posto + "°"}`}
              >
                {c.posto === null ? "·" : c.posto}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="quando-nota">
        {frase}
        {perche.length ? " Lo tiene giù: " + perche.join("; ") + "." : ""}
      </p>
      <p className="quando-come">Col calendario, il 15 di ogni mese all'ora dell'occasione; col meteo vero cambia un po'.</p>
    </section>
  );
}
