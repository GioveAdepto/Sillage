/* La pagina di Fragrantica da una schermata: tutta la pagina in un'immagine sola, o un pezzo qualunque (le barre di
   durata e scia, gli accordi, la piramide). Il lettore trova le parole e da quelle si risale alle barre, che si
   misurano al pixel: così non importa quanto è lunga l'immagine, chiara o scura, o che cosa c'è in mezzo.
   La scia e la durata vengono dai VOTI (la barra più lunga), mai dall'etichetta della cartolina, che arrotonda in su
   (scelta dell'utente del 27/12/2026). Tarata su Ombre Noire (scura) e Acqua di Giò EDP (chiara):
   app/strumenti/tara-pagina.mjs. Niente React e niente canvas: la usano anche le prove in Node. */
import type { Immagine, Riquadro, Stagioni } from "./misura";
import { aCento } from "./misura";
import { ACCORDI_NOTI, capisciAccordo, capisciPiramide, nomeEConcentrazione, piuVicina, preparaSchermata, ritaglio, type Note, type Parola, type Riconosci } from "./scritte";

/** Un'immagine anche lunghissima, letta a strisce (sull'iPhone un canvas di tutta la pagina non ci sta). */
export interface Sorgente {
  width: number;
  height: number;
  striscia(y0: number, y1: number): Promise<Immagine>;
}
export const sorgenteDa = (img: Immagine): Sorgente => ({
  width: img.width,
  height: img.height,
  striscia: async (y0, y1) => ({ width: img.width, height: y1 - y0, data: img.data.subarray(y0 * img.width * 4, y1 * img.width * 4) })
});

export const VOCI_DURATA = ["scarsa", "debole", "moderata", "buona", "ottima"] as const;
export const VOCI_SCIA = ["leggera", "moderata", "intensa", "enorme"] as const;
/** Le voci di Fragrantica con i nomi del catalogo. */
export const NOMI_SCIA = ["Intimo", "Moderato", "Forte", "Enorme"];

/** I voti di una domanda: la lunghezza di ogni barra (in % del binario) e i numeri scritti, se letti bene. */
export interface Voti {
  barre: number[];
  numeri: string[] | null;
}
export interface Pagina {
  nome: string;
  conc: string;
  marchio: string;
  genere: "" | "uomo" | "donna" | "unisex";
  voto: number | null;
  voti: number | null;
  accordi: { nome: string; forza: number }[];
  stagioni: Stagioni | null;
  giorno: number | null;
  piramide: Note;
  durata: Voti | null;
  scia: Voti | null;
  /** dov'è la boccetta (in pixel della sorgente) e se lo sfondo è chiaro: solo così si ritaglia da sola */
  boccetta: (Riquadro & { chiara: boolean }) | null;
}

// ── dai voti ai valori ──

const quanti = (s: string) => {
  const m = /^(\d+(?:[.,]\d+)?)(k?)$/i.exec(s.trim());
  return m ? (m[2] ? Number(m[1].replace(",", ".")) * 1000 : Number(m[1].replace(/[.,]/g, ""))) : NaN;
};
const valori = (v: Voti) => (v.numeri ? v.numeri.map(quanti) : v.barre);

/** La scia: la risposta più votata. Se la seconda le arriva entro il 10% sono «in bilico» e sceglie chi aggiunge. */
export function sciaDaVoti(v: Voti): { scia: string; bilico: [string, string] | null } {
  const o = valori(v)
    .map((n, i) => ({ n, i }))
    .sort((a, b) => b.n - a.n || v.barre[b.i] - v.barre[a.i]);
  if (!o[0].n) return { scia: "", bilico: null };
  const vicine = (o[0].n - o[1].n) / o[0].n <= 0.1;
  return vicine ? { scia: "", bilico: [NOMI_SCIA[o[0].i], NOMI_SCIA[o[1].i]] } : { scia: NOMI_SCIA[o[0].i], bilico: null };
}
/** Le ore dai voti di durata: la pagina non le scrive, la cartolina sì. Dalla media dei voti (scarsa 1 … ottima 5),
    tarata sui 43 profumi ricontrollati il 27/12: stesse ore del catalogo in 42 su 43. */
export function oreDaVoti(v: Voti): number | null {
  const n = valori(v);
  const somma = n.reduce((a, b) => a + b, 0);
  if (!somma) return null;
  return Math.max(1, Math.round((n.reduce((a, b, i) => a + b * (i + 1), 0) / somma) * 2.15 - 0.57));
}
/** La barra di un accordo sulla pagina va da 30 a 100, la forza del catalogo (quella della cartolina) da 40 a 100. */
export const forzaDaBarra = (pct: number) => Math.round(100 - ((100 - pct) * 6) / 7);
/** Il giorno in %: la quota dei voti riportata alla scala della cartolina, che il catalogo usa ovunque (la cartolina
    non scende sotto 20 né supera 84). Confrontata su otto profumi: entro un punto o due. */
export const giornoDaVoti = (giorno: number, notte: number) => (giorno + notte > 0 ? Math.round(20 + (64 * giorno) / (giorno + notte)) : null);

// ── colori ──

type Rgb = [number, number, number];
const diff = (a: Rgb, b: Rgb) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const tinta = (c: Rgb) => Math.max(...c) - Math.min(...c);
const verdacqua = (c: Rgb) => c[1] - c[0] > 40 && c[2] - c[0] > 30 && Math.abs(c[1] - c[2]) < 45;
const pixel = (img: Immagine) => (x: number, y: number): Rgb => {
  const i = (Math.max(0, Math.min(img.height - 1, Math.round(y))) * img.width + Math.max(0, Math.min(img.width - 1, Math.round(x)))) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
};
const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

/** Nero su bianco, qualunque sia lo sfondo: ogni quadretto confronta i pixel con la luminosità più comune lì attorno
    (la pagina è scura, i riquadri della pubblicità bianchi, le schede sfumate). */
export function neroSuBianco(img: Immagine): Immagine {
  const { width: W, height: H, data: d } = img;
  const L = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) L[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
  const Q = 24,
    gw = Math.ceil(W / Q),
    gh = Math.ceil(H / Q);
  // un istogramma a 32 gradini per quadretto; lo sfondo è il gradino più pieno nei nove quadretti attorno
  const ist = new Uint16Array(gw * gh * 32);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ist[(((y / Q) | 0) * gw + ((x / Q) | 0)) * 32 + (L[y * W + x] >> 3)]++;
  const fondo = new Uint8Array(gw * gh);
  const conta = new Uint32Array(32);
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) {
      conta.fill(0);
      for (let y = Math.max(0, gy - 1); y <= Math.min(gh - 1, gy + 1); y++)
        for (let x = Math.max(0, gx - 1); x <= Math.min(gw - 1, gx + 1); x++) for (let k = 0; k < 32; k++) conta[k] += ist[(y * gw + x) * 32 + k];
      let m = 0;
      for (let k = 1; k < 32; k++) if (conta[k] > conta[m]) m = k;
      fondo[gy * gw + gx] = m * 8 + 4;
    }
  const out = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const v = 255 - Math.max(0, (Math.abs(L[i] - fondo[((y / Q) | 0) * gw + ((x / Q) | 0)]) - 16) * 2);
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
    }
  return { width: W, height: H, data: out };
}

// ── le parole ──

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const cx = (p: Parola) => (p.x0 + p.x1) / 2;
const cy = (p: Parola) => (p.y0 + p.y1) / 2;
/** Una parola attesa, letta giusta o con una lettera storta se è lunga. */
const eLa = (p: Parola, attesa: string) => {
  const n = norm(p.testo);
  return n === attesa || (n.length >= 6 && Math.abs(n.length - attesa.length) <= 1 && piuVicina(n, [attesa], 8) !== null);
};

const PEZZO = 1400,
  SOPRA = 160;
async function paroleDi(s: Sorgente, riconosci: Riconosci, basta: (ps: Parola[]) => boolean, avanza?: (quanto: number) => void) {
  const out: Parola[] = [];
  for (let da = 0; ; da += PEZZO - SOPRA) {
    const a = Math.min(s.height, da + PEZZO);
    const l = await riconosci(neroSuBianco(await s.striscia(da, a)), "sparso");
    // le strisce si sovrappongono: ogni parola si prende da quella in cui sta più lontana dal taglio
    const min = da ? da + SOPRA / 2 : 0,
      max = a < s.height ? a - SOPRA / 2 : Infinity;
    for (const p of l.parole) {
      const q = { ...p, testo: p.testo.trim(), y0: p.y0 + da, y1: p.y1 + da };
      if (q.testo && cy(q) >= min && cy(q) < max) out.push(q);
    }
    avanza?.(a / s.height);
    if (a >= s.height || basta(out)) return out;
  }
}

/** Le parole in paragrafi: prima le righe (divise dove c'è molto spazio), poi le righe una sotto l'altra. */
export function paragrafi(ps: Parola[]): string[] {
  type Riga = { x0: number; x1: number; y0: number; y1: number; h: number; parole: Parola[] };
  const buone = ps.filter((p) => p.conf >= 30);
  const righe: Riga[] = [];
  for (const p of [...buone].sort((a, b) => a.x0 - b.x0)) {
    const h = p.y1 - p.y0;
    const r = righe.find((r) => cy(p) > r.y0 - r.h * 0.1 && cy(p) < r.y1 + r.h * 0.1 && p.x0 - r.x1 < Math.max(h, r.h) * 1.6 && p.x0 >= r.x1 - r.h);
    if (r) {
      r.parole.push(p);
      r.x1 = Math.max(r.x1, p.x1);
      if (h > r.h) [r.y0, r.y1, r.h] = [p.y0, p.y1, h];
    } else righe.push({ x0: p.x0, x1: p.x1, y0: p.y0, y1: p.y1, h, parole: [p] });
  }
  const blocchi: { x0: number; y1: number; h: number; testo: string }[] = [];
  for (const r of righe.sort((a, b) => a.y0 - b.y0)) {
    const testo = r.parole.map((p) => p.testo).join(" ");
    const b = blocchi.find((b) => Math.abs(b.x0 - r.x0) < b.h * 1.2 && r.y0 - b.y1 < b.h * 1.8 && r.y0 - b.y1 > -b.h);
    if (b) {
      b.testo += " " + testo;
      b.y1 = r.y1;
      b.h = Math.max(b.h, r.h);
    } else blocchi.push({ x0: r.x0, y1: r.y1, h: r.h, testo });
  }
  return blocchi.map((b) => b.testo);
}

// ── la frase che descrive il profumo ──

const iniziali = (s: string) => s.replace(/(^|[\s(-])([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());

/** «Ombre Noire di Lalique è una fragranza del gruppo Orientale Speziato da uomo. … Le note di testa sono A, B e C; le
    note di cuore sono …»: nome, marchio, genere e piramide, tutto scritto. `righe`: le altre scritte della pagina, dove
    il marchio sta da solo sopra il suo logo (serve quando nel nome o nel marchio c'è un altro «di»). */
export function capisciFrase(testo: string, marchi: readonly string[] = [], note: readonly string[] = [], righe: readonly string[] = []) {
  const t = testo.replace(/\s+/g, " ").replace(/’/g, "'");
  const out = { nome: "", conc: "", marchio: "", genere: "" as Pagina["genere"], piramide: { testa: [], cuore: [], fondo: [] } as Note };
  const m = /^\W*(.+?)\s+\S{1,2}\s+una\s+(?:nuova\s+)?fragranza\b([^.]*)/i.exec(t);
  if (m) {
    const g = m[2].toLowerCase();
    out.genere = /uomo\s+e\s+donna|donna\s+e\s+uomo|unisex/.test(g) ? "unisex" : /\buomo\b/.test(g) ? "uomo" : /\bdonna\b/.test(g) ? "donna" : "";
    const parti = m[1].split(/\s+di\s+/);
    const tagli = parti.slice(1).map((_, i) => [parti.slice(0, i + 1).join(" di "), parti.slice(i + 1).join(" di ")] as const);
    const soli = new Set([...righe, ...marchi].map(norm));
    const [nome, marchio] = tagli.find(([, b]) => soli.has(norm(b))) ?? tagli[tagli.length - 1] ?? [m[1], ""];
    out.marchio = marchi.find((x) => norm(x) === norm(marchio)) ?? piuVicina(marchio, marchi, 7) ?? marchio;
    Object.assign(out, nomeEConcentrazione(nome, out.marchio));
  }
  const elenco = (s: string) => [
    ...new Set(
      s
        .replace(/\([^)]*\)/g, " ")
        .replace(/\s+e\s+(?!.*\s+e\s+)/, ", ")
        .split(/\s*,\s*/)
        .map((x) => x.replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ')]+$/g, "").replace(/\s+/g, " "))
        .filter((x) => x.length >= 3)
        .map((x) => piuVicina(x, note, 6) ?? iniziali(x).replace(/\b(Di|De|Da|Del|Della|E|Al)\b(?=\s)/g, (w) => w.toLowerCase()))
    )
  ];
  const re = /\bnot[ae]\s+di\s+(testa|cuore|base|fondo)\s+(?:sono|\S{1,2})\s+(.+?)(?=\s*[;:.](?:\s|$)|\s*,?\s*l[ea]\s+not[ae]\s+di\s|$)/gi;
  for (let x = re.exec(t); x; x = re.exec(t)) out.piramide[x[1].toLowerCase() === "testa" ? "testa" : x[1].toLowerCase() === "cuore" ? "cuore" : "fondo"] = elenco(x[2]);
  if (!out.piramide.testa.length && !out.piramide.cuore.length && !out.piramide.fondo.length) {
    const piatte = /\bnot[ae]\s+(?:principal[ei]\s+)?(?:sono|è)\s+(.+?)(?=\s*[;.](?:\s|$)|$)/i.exec(t);
    if (piatte) out.piramide.cuore = elenco(piatte[1]);
  }
  return out;
}

// ── durata e scia ──

/** Le righe di una domanda: le voci una sotto l'altra, allineate e a passo uguale. Ne bastano tre: le altre si
    mettono al loro posto (la lettura salta una parola, o ci sta sopra un tasto della pagina). */
export function trovaRighe(ps: Parola[], voci: readonly string[]) {
  const c = ps.flatMap((p) => voci.flatMap((v, i) => (eLa(p, v) ? [{ p, i }] : [])));
  let meglio: { y: number; passo: number; x0: number; x1: number; h: number; n: number } | null = null;
  for (const a of c)
    for (const b of c) {
      if (b.i <= a.i) continue;
      const h = Math.max(a.p.y1 - a.p.y0, b.p.y1 - b.p.y0);
      const passo = (cy(b.p) - cy(a.p)) / (b.i - a.i);
      if (passo < h * 1.2 || passo > h * 6 || Math.abs(a.p.x0 - b.p.x0) > h) continue;
      const y = cy(a.p) - a.i * passo;
      const dentro = voci.map((_, i) => c.find((k) => k.i === i && Math.abs(cy(k.p) - (y + i * passo)) < passo * 0.2 && Math.abs(k.p.x0 - a.p.x0) <= h)).filter((k) => !!k);
      if (!meglio || dentro.length > meglio.n) meglio = { y, passo, h, n: dentro.length, x0: Math.min(...dentro.map((k) => k.p.x0)), x1: Math.max(...dentro.map((k) => k.p.x1)) };
    }
  return meglio && meglio.n >= 3 ? meglio : null;
}

async function leggiVoti(s: Sorgente, ps: Parola[], voci: readonly string[], riconosci: Riconosci): Promise<Voti | null> {
  const r = trovaRighe(ps, voci);
  if (!r) return null;
  const da = Math.max(0, Math.floor(r.y - r.passo)),
    a = Math.min(s.height, Math.ceil(r.y + r.passo * voci.length));
  const img = await s.striscia(da, a);
  const px = pixel(img);
  // ogni riga: il primo e l'ultimo pixel verdacqua, all'altezza in cui la barra è più lunga
  const righe = voci.map((_, i) => {
    let meglio = { y: r.y + i * r.passo - da, x0: -1, x1: -1 };
    for (let y = r.y + i * r.passo - da - r.passo * 0.2; y <= r.y + i * r.passo - da + r.passo * 0.2; y++) {
      let x0 = -1,
        x1 = -1;
      for (let x = Math.ceil(r.x1); x < img.width; x++) {
        if (verdacqua(px(x, y))) {
          if (x0 < 0) x0 = x;
          x1 = x;
        } else if (x0 >= 0 && x - x1 > 3) break;
      }
      if (x0 >= 0 && x1 - x0 > meglio.x1 - meglio.x0) meglio = { y, x0, x1 };
    }
    return meglio;
  });
  const piene = righe.filter((b) => b.x0 >= 0);
  if (!piene.length) return null;
  const x0 = mediana(piene.map((b) => b.x0));
  // il binario: grigio, da dove finisce il colore; un tasto della pagina può coprirne qualcuno, vale il più lungo
  let fine = x0;
  const altezza = mediana(piene.map((b) => b.y)) - Math.round(mediana(piene.map((b) => b.y)));
  righe.forEach((b, i) => {
    const y = b.x0 >= 0 ? b.y : piene[0].y + (i - righe.indexOf(piene[0])) * r.passo + altezza;
    let x = (b.x0 >= 0 ? b.x1 : x0) + 5;
    const grigio = px(x, y);
    while (x < img.width - 1 && diff(px(x + 1, y), grigio) < 30) x++;
    if (x < img.width - 1) fine = Math.max(fine, x, b.x1);
  });
  const largo = fine - x0 + 1;
  if (largo < r.h * 3) return null;
  const barre = righe.map((b) => (b.x0 >= 0 && Math.abs(b.x0 - x0) < largo * 0.03 ? Math.min(100, Math.round(((b.x1 - x0 + 1) / largo) * 100)) : 0));
  if (!barre.some((b) => b > 0) || Math.abs(barre.reduce((x, y) => x + y, 0) - 100) > 12) return null; // non sono quote di voti

  // i numeri, fra la voce e la barra: valgono solo se vanno d'accordo con le barre
  const letti: string[] = [];
  for (let i = 0; i < voci.length; i++) {
    const y = r.y + i * r.passo - da;
    const zona = ritaglio(neroSuBianco(img), r.x1 + r.h * 0.4, y - r.passo * 0.36, x0 - r.h * 0.15, y + r.passo * 0.42, 2);
    letti.push((await riconosci(zona, "riga")).testo.replace(/\s/g, "").replace(/[oO]/g, "0").replace(/[Il|]/g, "1").replace(/^[^\d]+|[^\dkK]+$/g, "").toLowerCase());
  }
  const n = letti.map(quanti);
  const somma = n.reduce((x, y) => x + y, 0);
  const tornano = n.every((v, i) => Number.isFinite(v) && Math.abs((v / somma) * 100 - barre[i]) <= 3.5);
  return { barre, numeri: tornano ? letti : null };
}

// ── stagioni, giorno e notte ──

const QUANDO = ["inverno", "primavera", "estate", "autunno", "giorno", "notte"] as const;
async function leggiQuando(s: Sorgente, ps: Parola[]): Promise<{ stagioni: Stagioni; giorno: number | null } | null> {
  const c = ps.flatMap((p) => QUANDO.flatMap((v, i) => (eLa(p, v) ? [{ p, i }] : [])));
  let meglio: { x: number; passo: number; y: number; h: number; n: number } | null = null;
  for (const a of c)
    for (const b of c) {
      if (b.i <= a.i) continue;
      const h = Math.max(a.p.y1 - a.p.y0, b.p.y1 - b.p.y0);
      const passo = (cx(b.p) - cx(a.p)) / (b.i - a.i);
      if (passo < h * 2 || Math.abs(cy(a.p) - cy(b.p)) > h * 0.6) continue;
      const x = cx(a.p) - a.i * passo;
      const n = QUANDO.filter((_, i) => c.some((k) => k.i === i && Math.abs(cx(k.p) - (x + i * passo)) < passo * 0.12 && Math.abs(cy(k.p) - cy(a.p)) < h * 0.6)).length;
      if (!meglio || n > meglio.n) meglio = { x, passo, h, n, y: Math.max(a.p.y1, b.p.y1) };
    }
  if (!meglio || meglio.n < 4) return null;
  const { x, passo, y } = meglio;
  const da = Math.max(0, Math.floor(y - 2)),
    a = Math.min(s.height, Math.ceil(y + passo * 0.5));
  const img = await s.striscia(da, a);
  const px = pixel(img);
  // la fila delle barre: subito sotto i nomi, tutte e sei staccate dallo sfondo (che si vede fra una e l'altra)
  const centri = QUANDO.map((_, i) => x + i * passo);
  // lo sfondo della fila: il colore di mezzo fra gli spazi che separano le barre (uno può stare sotto un tasto)
  const sfondi = Array.from({ length: img.height }, (_, yy) => {
    const vuoti = centri.slice(0, 5).map((c0) => px(c0 + passo * 0.5, yy));
    return [0, 1, 2].map((k) => mediana(vuoti.map((v) => v[k]))) as Rgb;
  });
  const stacca = (yy: number, xx: number) => diff(px(xx, yy), sfondi[yy]) > 24;
  let su = -1,
    giu = -1;
  for (let yy = 0; yy < img.height; yy++) {
    const piena = centri.every((c0) => [-0.3, 0, 0.3].every((f) => stacca(yy, c0 + passo * f)));
    if (piena) {
      if (su < 0) su = yy;
      giu = yy;
    } else if (su >= 0 && giu - su >= 2) break;
    else su = giu = -1;
  }
  if (su < 0 || giu - su > passo * 0.25) return null;
  const ym = Math.round((su + giu) / 2);
  const quote = centri.map((c0) => {
    let sx = Math.round(c0),
      dx = sx;
    while (sx > c0 - passo * 0.5 && stacca(ym, sx - 1)) sx--;
    while (dx < c0 + passo * 0.5 && stacca(ym, dx + 1)) dx++;
    // il riempimento: ogni pixel somiglia più al colore acceso dell'inizio o al grigio del binario?
    let colore = px(sx + 1, ym);
    for (let k = sx; k < sx + (dx - sx) * 0.06; k++) if (tinta(px(k, ym)) > tinta(colore)) colore = px(k, ym);
    const grigio = px(dx - 3, ym);
    if (tinta(colore) < 35) return 0;
    if (diff(colore, grigio) < 60) return 1;
    let fine = dx;
    while (fine > sx && diff(px(fine, ym), colore) >= diff(px(fine, ym), grigio)) fine--;
    return (fine - sx + 1) / (dx - sx + 1);
  });
  if (!quote.slice(0, 4).some((q) => q > 0.9)) return null; // la stagione più votata riempie la sua barra
  return {
    stagioni: aCento({ inverno: quote[0], primavera: quote[1], estate: quote[2], autunno: quote[3] }),
    giorno: giornoDaVoti(quote[4], quote[5])
  };
}

// ── accordi ──

async function leggiAccordi(s: Sorgente, ps: Parola[], riconosci: Riconosci, noti: readonly string[]) {
  // «Accordi Principali», la prima volta (più giù la pagina può mostrare la foto di una cartolina)
  const titolo = ps
    .filter((p) => eLa(p, "accordi"))
    .map((p) => ({ p, q: ps.find((q) => eLa(q, "principali") && Math.abs(cy(q) - cy(p)) < (p.y1 - p.y0) * 0.8 && q.x0 > p.x1 && q.x0 - p.x1 < (p.y1 - p.y0) * 2) }))
    .filter((t) => t.q)
    .sort((a, b) => a.p.y0 - b.p.y0)[0];
  if (!titolo) return null;
  const h = titolo.p.y1 - titolo.p.y0;
  const mezzo = (titolo.p.x0 + titolo.q!.x1) / 2;
  const da = Math.max(0, Math.floor(titolo.p.y1 + h * 0.3)),
    a = Math.min(s.height, Math.ceil(titolo.p.y1 + h * 22));
  const img = await s.striscia(da, a);
  const px = pixel(img);
  const fondo = px(mezzo, 0);
  const fuori = (x: number, y: number) => diff(px(x, y), fondo) > 12;
  // la prima barra: piena, centrata sotto il titolo
  let su = 0;
  while (su < h * 3 && ![-1, -0.5, 0.5, 1].every((f) => [0, 2, 4].every((k) => diff(px(mezzo + f * h * 3, su + k), fondo) > 30))) su++;
  if (su >= h * 3) return null;
  // i suoi bordi, sopra la scritta: il primo punto più simile allo sfondo che alla barra
  const alto = su + 4,
    prima = px(mezzo - h * 3, alto);
  const barra = (x: number) => diff(px(x, alto), prima) < diff(px(x, alto), fondo);
  let x0 = Math.round(mezzo - h * 3),
    x1 = Math.round(mezzo + h * 3);
  while (x0 > 0 && (barra(x0 - 1) || barra(x0 - 3))) x0--;
  while (x1 < img.width - 1 && (barra(x1 + 1) || barra(x1 + 3))) x1++;
  /* il passo: le barre sono attaccate e alte uguali, quindi si prova ogni passo e vale quello per cui i cambi di
     colore lungo il bordo sinistro cadono fra una barra e l'altra, e non dentro */
  const salto = (y: number) => diff(px(x0 + 4, y - 3), px(x0 + 4, y + 3));
  let passo = 0,
    punti = 0;
  for (let p = h; p <= h * 2.6; p += 0.25) {
    let n = 0;
    for (let k = 1; k <= 4; k++) n += Math.min(200, salto(su + k * p)) - Math.min(200, salto(su + (k - 0.5) * p));
    if (n > punti) [punti, passo] = [n, p];
  }
  if (!passo) return null;
  const accordi: { nome: string; forza: number }[] = [];
  let ultima = 101;
  for (let i = 0; i < 5; i++) {
    const y0 = su + i * passo;
    const y = Math.round(y0 + passo * 0.22);
    if (y0 + passo > img.height || !fuori(x0 + 4, y)) break;
    const colore = px(x0 + 4, y);
    let dx = x0 + 4;
    for (let x = x1; x > dx; x--) if (diff(px(x, y), colore) < diff(px(x, y), fondo) && diff(px(x - 2, y), colore) < diff(px(x - 2, y), fondo)) dx = x;
    const pct = Math.min(100, ((dx - x0 + 1) / (x1 - x0 + 1)) * 100);
    if (pct < 25 || pct > ultima + 1.5) break;
    ultima = pct;
    // solo la scritta: il lettore si perde se attorno c'è molto vuoto o l'angolo arrotondato della barra
    const inchiostro = (x: number, yy: number) => Math.max(0, Math.min(255, (diff(px(x, yy), colore) - 60) * 2.2));
    let sx = dx,
      fine = x0;
    for (let x = x0 + 6; x < dx - passo * 0.3; x++) {
      let n = 0;
      for (let yy = y0 + passo * 0.25; yy < y0 + passo * 0.75; yy++) if (inchiostro(x, yy) > 128) n++;
      if (n >= 2) [sx, fine] = [Math.min(sx, x), x];
    }
    if (sx >= fine) [sx, fine] = [x0 + 12, dx - 12];
    const riga = (scala: number) => ritaglio(img, sx - 6, y0 + passo * 0.1, fine + 7, y0 + passo * 0.92, scala, inchiostro);
    let l = await riconosci(riga(2), "riga");
    // le lettere grasse, ingrandite, si toccano e il lettore non le vede: si riprova in piccolo, poi vale la prima
    // lettura della pagina
    if (!/[a-zà-ÿ]{3}/i.test(l.testo)) l = await riconosci(riga(1), "riga");
    if (!/[a-zà-ÿ]{3}/i.test(l.testo)) {
      const qui = ps.filter((p) => cy(p) > da + y0 && cy(p) < da + y0 + passo && cx(p) > x0 && cx(p) < x1).sort((a, b) => a.x0 - b.x0);
      l = { testo: qui.map((p) => p.testo).join(" "), parole: qui };
    }
    // «speziato fre…»: un nome troncato si completa se uno solo comincia così
    const tronco = /^(.*?)\s*(?:\.{2,}|…)\s*$/.exec(l.testo.trim());
    const tutti = [...new Set([...noti, ...ACCORDI_NOTI])];
    const interi = tronco ? tutti.filter((n) => norm(n).startsWith(norm(tronco[1]))) : [];
    accordi.push({ nome: interi.length === 1 ? interi[0] : iniziali(capisciAccordo(l, tutti)), forza: forzaDaBarra(pct) });
  }
  if (!accordi.length) return null;
  const boccetta = {
    x: Math.max(0, Math.round(x0 - passo * 9.4)),
    y: Math.max(0, Math.round(da + su - passo * 6)),
    w: Math.round(Math.min(x0, passo * 9.4) - passo * 0.4),
    h: Math.round(passo * 15),
    chiara: fondo[0] + fondo[1] + fondo[2] > 700
  };
  return { accordi, boccetta };
}

// ── tutto insieme ──

type Noti = { accordi?: readonly string[]; note?: readonly string[]; marchi?: readonly string[] };
export async function leggiPagina(s: Sorgente, riconosci: Riconosci, noti: Noti = {}, avanza?: (quanto: number) => void): Promise<Pagina> {
  /* durata e scia stanno in fondo: trovate quelle insieme agli accordi, il resto (recensioni, notizie) non serve */
  const ps = await paroleDi(s, riconosci, (p) => !!trovaRighe(p, VOCI_SCIA) && !!trovaRighe(p, VOCI_DURATA) && p.some((w) => eLa(w, "accordi")), avanza);
  const testi = paragrafi(ps);
  const frase = testi.find((t) => /una\s+(nuova\s+)?fragranza/i.test(t)) ?? testi.find((t) => /not[ae]\s+di\s+(testa|cuore|base)\s/i.test(t)) ?? "";
  const f = capisciFrase(frase, noti.marchi, noti.note, testi);
  const tutto = testi.join("\n");
  const v = /([1-5])\s?[.,]\s?(\d{1,2})\s+su\s+5\s+con\s+(\d[\d.,]*)\s*vot/i.exec(tutto);
  const acc = await leggiAccordi(s, ps, riconosci, noti.accordi ?? []);
  const quando = await leggiQuando(s, ps);

  // senza la frase, la piramide con le icone: dal suo primo titolo in giù
  let piramide = f.piramide;
  if (!piramide.testa.length && !piramide.cuore.length && !piramide.fondo.length) {
    const titoli = ps.filter((p) => eLa(p, "apertura") || eLa(p, "centrali") || (eLa(p, "base") && ps.some((q) => eLa(q, "note") && Math.abs(cy(q) - cy(p)) < p.y1 - p.y0)));
    if (titoli.length) {
      const h = mediana(titoli.map((p) => p.y1 - p.y0));
      const fine = ps.find((p) => eLa(p, "ingredienti") && p.y0 > titoli[0].y0)?.y0 ?? Math.max(...titoli.map((p) => p.y1)) + h * 24;
      const da = Math.max(0, Math.round(Math.min(...titoli.map((p) => p.y0)) - h * 2));
      const pronta = preparaSchermata(await s.striscia(da, Math.min(s.height, Math.round(fine - h))));
      piramide = capisciPiramide(await riconosci(pronta, "sparso"), noti.note ?? [], pronta.icone);
    }
  }
  return {
    nome: f.nome,
    conc: f.conc,
    marchio: f.marchio,
    genere: f.genere,
    voto: v ? Number(v[1] + "." + v[2]) : null,
    voti: v ? Number(v[3].replace(/\D/g, "")) || null : null,
    accordi: acc?.accordi ?? [],
    stagioni: quando?.stagioni ?? null,
    giorno: quando?.giorno ?? null,
    piramide,
    durata: await leggiVoti(s, ps, VOCI_DURATA, riconosci),
    scia: await leggiVoti(s, ps, VOCI_SCIA, riconosci),
    boccetta: acc?.boccetta ?? null
  };
}
/** Che cosa si è trovato, a parole (per dirlo a chi aggiunge). Vuoto: non è una pagina di Fragrantica. */
export function trovatoIn(p: Pagina): string[] {
  return [
    p.nome && "nome",
    p.voto && "voto",
    p.accordi.length && "accordi",
    p.stagioni && "stagioni",
    p.piramide.testa.length + p.piramide.cuore.length + p.piramide.fondo.length && "note",
    p.durata && "durata",
    p.scia && "scia"
  ].filter((x): x is string => !!x);
}
/** A che larghezza leggere: sul telefono la pagina è larga 400 punti e il lettore vuole caratteri di una ventina di
    pixel, quindi 800; se così non si trova niente (una schermata del computer), più in grande. */
export const larghezzePagina = (w: number) => [...new Set([w > 1700 ? Math.min(w, 2600) : 800, Math.min(2600, w > 800 ? w * 2 : 1200)])];
