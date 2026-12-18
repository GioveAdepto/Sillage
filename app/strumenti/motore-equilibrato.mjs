/* Prima/dopo del motore equilibrato di Consigliami (scelta dell'utente del 18/12): per ogni profumo, quante volte entra
   tra i primi cinque e quante è il primo, col punteggio classico (`classico: true`) e col motore nuovo (tono della
   situazione e delGiorno). Un giorno ogni tre per un anno, le 7 occasioni, di giorno e di sera, senza meteo (il
   calendario) o con `--meteo` (un clima medio del centro-nord, ora per ora). Più qualche caso limite stampato per esteso.

   Si lancia dalla cartella app/:   node strumenti/motore-equilibrato.mjs [--meteo] [--ponte]
   Solo un resoconto: non esce mai con errore (le prove vere sono prima-dopo.mjs e prova-outfit.mjs). */
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const QUI = dirname(fileURLToPath(import.meta.url));
const APP = join(QUI, "..");
const REPO = join(APP, "..");
const grezzi = process.argv.includes("--ponte")
  ? (await (await fetch("https://sillage.danilo-moro96.workers.dev/api")).json()).profumi
  : JSON.parse(readFileSync(join(REPO, "data", "profumi.json"), "utf8"));
const profumi = grezzi
  .filter((p) => String(p.attivo ?? "si") !== "no")
  .map((p) => ({ ...p, accordi: Array.isArray(p.accordi) ? p.accordi : [], note: p.note ?? "" }));

// l'orologio finto: candidati riceve un giorno preciso, Date.now() serve al meteo
const VeraData = Date;
let ORA = VeraData.now();
class DataFinta extends VeraData {
  constructor(...a) {
    if (a.length) super(...a);
    else super(ORA);
  }
  static now() {
    return ORA;
  }
}
globalThis.Date = DataFinta;

const uscita = await build({
  stdin: { contents: `export * from "./src/consiglio"; export { SITUAZIONI, situazioneDi } from "./src/situazioni";`, resolveDir: APP, loader: "ts" },
  bundle: true, format: "esm", platform: "node", write: false
});
const cartella = mkdtempSync(join(tmpdir(), "motore-equilibrato-"));
writeFileSync(join(cartella, "c.mjs"), uscita.outputFiles[0].text);
const C = await import(pathToFileURL(join(cartella, "c.mjs")).href);

// il clima medio (minima e massima per mese) e l'umidità, per --meteo
const CLIMA = [[0, 7], [1, 9], [4, 14], [7, 18], [12, 23], [16, 27], [18, 30], [18, 30], [14, 25], [10, 19], [5, 12], [1, 8]];
const UMID = [80, 75, 70, 70, 70, 65, 60, 62, 68, 78, 82, 82];
const TRAMONTO = [17, 17.7, 18.3, 19.9, 20.5, 21, 21, 20.4, 19.5, 18.6, 17, 16.8];
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
function meteoPer(da) {
  const ore = [], d0 = new VeraData(da);
  d0.setHours(0, 0, 0, 0);
  for (let h = 0; h < 48; h++) {
    const d = new VeraData(d0.getTime() + h * 36e5), [mi, ma] = CLIMA[d.getMonth()];
    const T = Math.round((mi + ma) / 2 + ((ma - mi) / 2) * Math.sin(((d.getHours() - 9) / 24) * 2 * Math.PI));
    ore.push({ t: iso(d), T, P: T, u: UMID[d.getMonth()], pp: 5, mm: 0, c: 1 });
  }
  const tr = new VeraData(d0), t = TRAMONTO[d0.getMonth()];
  tr.setHours(Math.floor(t), Math.round((t % 1) * 60));
  const a = ore[da.getHours()];
  return { quando: da.getTime() - 36e5, temperatura: a.T, percepita: a.P, umidita: a.u, precipitazioni: 0, codice: 1, tramonto: iso(tr), tramonti: [iso(tr)], ore };
}

const conMeteo = process.argv.includes("--meteo");
const MOMENTI = { ufficio: [9], palestra: [18], quotidiano: [10, 20], casa: [10, 20], appuntamento: [12, 20], formale: [11, 20], festivita: [12, 20] };
const conta = { classico: new Map(), nuovo: new Map() };
let casi = 0;
const diversi = { classico: {}, nuovo: {} };
for (let g = 0; g < 365; g += 3)
  for (const [occ] of C.OCCASIONI)
    for (const h of MOMENTI[occ]) {
      const da = new DataFinta(2026, 0, 1 + g, h, 0);
      ORA = da.getTime() - 36e5;
      const meteo = conMeteo ? meteoPer(da) : null;
      const tono = occ === "palestra" ? "sport" : null;
      const liste = {
        classico: C.candidati(profumi, occ, da, { meteo, classico: true }),
        nuovo: C.delGiorno(C.candidati(profumi, occ, da, { meteo, tono }), C.semeDi(da, occ, tono))
      };
      casi++;
      for (const k of ["classico", "nuovo"]) {
        liste[k].slice(0, 5).forEach((c, i) => {
          const v = conta[k].get(c.p.id) ?? [0, 0];
          v[0]++;
          if (!i) v[1]++;
          conta[k].set(c.p.id, v);
          ((diversi[k][occ + h] ??= new Set())).add(c.p.id);
        });
      }
    }
globalThis.Date = VeraData;

const pc = (n) => ((100 * n) / casi).toFixed(1).padStart(5);
const nome = (p) => `${p.id} ${p.brand} ${p.name}`.slice(0, 38).padEnd(38);
console.log(`Motore equilibrato, ${casi} classifiche (${conMeteo ? "con un meteo medio" : "solo calendario"}), ${profumi.length} profumi.`);
console.log(`${"".padEnd(38)}   nei primi 5 %      primo %\n${"".padEnd(38)}   prima   dopo   prima  dopo`);
const righe = profumi.map((p) => ({ p, a: conta.classico.get(p.id) ?? [0, 0], b: conta.nuovo.get(p.id) ?? [0, 0] })).sort((x, y) => x.a[0] - y.a[0]);
for (const { p, a, b } of righe) console.log(`${nome(p)}  ${pc(a[0])}  ${pc(b[0])}   ${pc(a[1])} ${pc(b[1])}`);
const sotto = (k, s) => righe.filter((x) => x[k][0] < (s * casi) / 100).length;
const massimo = (k) => Math.max(...righe.map((x) => x[k][0]));
const dv = (k) => Object.values(diversi[k]).map((x) => x.size);
console.log(`\nsotto l'1%: ${sotto("a", 1)} → ${sotto("b", 1)} · sotto il 3%: ${sotto("a", 3)} → ${sotto("b", 3)} · il più presente: ${pc(massimo("a")).trim()}% → ${pc(massimo("b")).trim()}%`);
console.log(`profumi diversi nei 5 per occasione e ora: ${Math.min(...dv("classico"))}–${Math.max(...dv("classico"))} → ${Math.min(...dv("nuovo"))}–${Math.max(...dv("nuovo"))}`);

// ── i casi limite, per esteso: 15 gennaio ──
globalThis.Date = DataFinta;
console.log("\nCasi limite, 15 gennaio (i primi cinque, prima → dopo):");
for (const [sit, h] of [["funerale", 10], ["colloquio", 9], ["sport", 18], ["discoteca", 23], ["amici", 20], ["appuntamento", 20]]) {
  const x = C.situazioneDi(sit);
  const da = new DataFinta(2026, 0, 15, h, 0);
  ORA = da.getTime() - 36e5;
  const prima = C.candidati(profumi, x.occasione, da, { classico: true }).slice(0, 5);
  const dopo = C.delGiorno(C.candidati(profumi, x.occasione, da, { tono: x.tono }), C.semeDi(da, x.occasione, x.tono)).slice(0, 5);
  const n = (l) => l.map((c) => c.p.name).join(", ");
  console.log(`- ${x.label} (${x.occasione}${x.tono ? ", " + x.tono : ""}):\n    prima: ${n(prima)}\n    dopo:  ${n(dopo)}`);
}
globalThis.Date = VeraData;
