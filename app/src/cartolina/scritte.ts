/* Le scritte della cartolina di Fragrantica (nome, marchio, genere, voto, voti, durata, scia, nomi degli accordi,
   note), lette NEL TELEFONO con un lettore di testo (Tesseract, src/cartolina/lettore.ts): niente AI a pagamento,
   niente rete dopo il primo uso. Qui c'è solo la parte che non dipende dal lettore: quali zone ritagliare (a
   partire dalle barre che la misura ha già trovato), come prepararle perché il lettore le legga bene, e come
   capire il testo letto, correggendolo con le parole già note (accordi e note del catalogo, scie di Fragrantica).
   Il lettore si passa da fuori: nelle prove ce n'è uno finto (app/LEGGIMI.md, «Prove»).
   Tarata sulle 38 cartoline di Danilo (app/strumenti/tara-scritte.mjs). */
import type { Immagine, Misura, Stagioni } from "./misura";

export interface Parola {
  testo: string;
  conf: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Letto {
  testo: string;
  parole: Parola[];
}
/** «riga»: una sola riga di testo (il nome di un accordo); «blocco»: più righe; «numeri»: più righe di sole cifre,
    punti e parentesi (il voto); «sparso»: scritte sparse per la pagina (una schermata). */
export type Riconosci = (img: Immagine, modo: "riga" | "blocco" | "numeri" | "sparso") => Promise<Letto>;

export interface Scritte {
  nome: string;
  /** la concentrazione, quando il titolo la dice («Eau de Parfum» ▸ EDP) */
  conc: string;
  marchio: string;
  genere: "" | "uomo" | "donna" | "unisex";
  voto: number | null;
  voti: number | null;
  durata: number | null;
  scia: string;
  accordi: string[];
  note: string[];
  /** solo dalla grafica nuova, che le scrive in cifre: le stagioni e il giorno in % (null se non lette bene) */
  stagioni?: Stagioni | null;
  giorno?: number | null;
}
export interface Note {
  testa: string[];
  cuore: string[];
  fondo: string[];
}

/** Gli accordi di Fragrantica in italiano: quelli del catalogo più gli altri che si incontrano. Servono solo a
    correggere una lettura quasi giusta («Speziat0 Fresco»): una parola lontana da tutte resta com'è letta. */
export const ACCORDI_NOTI = [
  "Acquatico", "Agrumato", "Alcolico", "Aldeidato", "Ambra", "Animalico", "Anice", "Aromatico", "Balsamico", "Benzina",
  "Cacao", "Caffè", "Canforato", "Cannabis", "Cannella", "Caramello", "Cera d'api", "Ciliegia", "Cioccolato", "Cocco",
  "Conifere", "Cuoiato", "Dolce", "Erbaceo", "Floreale", "Floreale Bianco", "Floreale Giallo", "Fresco", "Frutta Secca",
  "Fruttato", "Fumoso", "Gommoso", "Iris", "Lattonico", "Lavanda", "Legnoso", "Mandorla", "Marino", "Metallico",
  "Mielato", "Minerale", "Muschiato", "Muschio Vegetale", "Oud", "Ozonico", "Patchouli", "Plastica", "Rosa", "Rum",
  "Sabbia", "Salato", "Saponoso", "Speziato Caldo", "Speziato Fresco", "Speziato Morbido", "Tabacco", "Talcato",
  "Terroso", "Tropicale", "Tuberosa", "Vanigliato", "Verde", "Vetiver", "Vino", "Violetta", "Vodka", "Whisky"
];
/** La scia sulla cartolina (nel catalogo al maschile: «Moderato»). */
export const SCIE = ["Intimo", "Moderato", "Forte", "Enorme", "Intima", "Moderata"];

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

function distanza(a: string, b: string) {
  if (a === b) return 0;
  const r = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prima = r[0];
    r[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = r[j];
      r[j] = Math.min(r[j] + 1, r[j - 1] + 1, prima + (a[i - 1] === b[j - 1] ? 0 : 1));
      prima = t;
    }
  }
  return r[b.length];
}
/** La parola nota più vicina a quella letta, se è davvero vicina (al più una lettera su `ogni` diversa). */
export function piuVicina(letta: string, note: readonly string[], ogni = 4): string | null {
  const n = norm(letta);
  if (n.length < 2) return null;
  let meglio: string | null = null,
    d = Infinity;
  for (const p of note) {
    const k = distanza(n, norm(p));
    if (k < d) {
      d = k;
      meglio = p;
    }
  }
  return meglio && d <= Math.max(1, Math.floor(n.length / ogni)) ? meglio : null;
}

/** Ripulisce una riga letta: via i segni sparsi ai bordi (|, «, punti), spazi singoli. */
export function pulisci(s: string) {
  return s
    .replace(/[|«»“”"_~=*•·§®©°^{}[\]<>\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9.')]+$/g, "");
}

// ── le zone e come prepararle ──

/** Ritaglio in scala di grigi: inchiostro scuro su bianco, contrasto tirato (lo sfondo sfumato diventa bianco),
    ingrandito di «scala» volte. `inchiostro(x, y)` può dire quanto è inchiostro un pixel (0-255), altrimenti si
    usa la luminosità. */
export function ritaglio(img: Immagine, x0: number, y0: number, x1: number, y1: number, scala = 2, inchiostro?: (x: number, y: number) => number): Immagine {
  x0 = Math.max(0, Math.round(x0));
  y0 = Math.max(0, Math.round(y0));
  x1 = Math.min(img.width, Math.round(x1));
  y1 = Math.min(img.height, Math.round(y1));
  const w = Math.max(1, x1 - x0),
    h = Math.max(1, y1 - y0);
  const g = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((y0 + y) * img.width + x0 + x) * 4;
      g[y * w + x] = inchiostro ? 255 - inchiostro(x0 + x, y0 + y) : 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
    }
  let nero = 0,
    bianco = 255;
  if (!inchiostro) {
    /* lo sfondo sfuma (e la cartolina ha la grana della compressione): ogni pixel si divide per lo sfondo
       vicino, il più chiaro in un intorno più largo dei tratti delle lettere; poi il 2° percentile è nero */
    const R = Math.max(6, Math.round(img.width * 0.012));
    const orizz = new Float32Array(w * h),
      fondo = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let m = 0;
        for (let k = Math.max(0, x - R); k <= Math.min(w - 1, x + R); k++) m = Math.max(m, g[y * w + k]);
        orizz[y * w + x] = m;
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let m = 0;
        for (let k = Math.max(0, y - R); k <= Math.min(h - 1, y + R); k++) m = Math.max(m, orizz[k * w + x]);
        fondo[y * w + x] = m;
      }
    for (let i = 0; i < g.length; i++) g[i] = (255 * g[i]) / Math.max(1, fondo[i]);
    const ord = Array.from(g).sort((a, b) => a - b);
    nero = Math.min(ord[Math.floor(ord.length * 0.02)], 180);
    bianco = 228;
  }
  // un margine bianco attorno: il lettore sbaglia le lettere attaccate al bordo
  const M = 8 * scala;
  const W = w * scala,
    H = h * scala;
  const out = new Uint8ClampedArray((W + 2 * M) * (H + 2 * M) * 4).fill(255);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // bilineare
      const fx = Math.min(w - 1, Math.max(0, (x + 0.5) / scala - 0.5)),
        fy = Math.min(h - 1, Math.max(0, (y + 0.5) / scala - 0.5));
      const ax = Math.floor(fx),
        ay = Math.floor(fy),
        bx = Math.min(w - 1, ax + 1),
        by = Math.min(h - 1, ay + 1);
      const tx = fx - ax,
        ty = fy - ay;
      const v = (g[ay * w + ax] * (1 - tx) + g[ay * w + bx] * tx) * (1 - ty) + (g[by * w + ax] * (1 - tx) + g[by * w + bx] * tx) * ty;
      const c = Math.max(0, Math.min(255, ((v - nero) / (bianco - nero)) * 255));
      const k = ((y + M) * (W + 2 * M) + x + M) * 4;
      out[k] = out[k + 1] = out[k + 2] = c;
    }
  return { width: W + 2 * M, height: H + 2 * M, data: out };
}

type Rgb = [number, number, number];
const diff = (a: Rgb, b: Rgb) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

/** Le zone della cartolina, in frazioni del lato (la cartolina è quadrata; le barre degli accordi dalla misura). */
export function zone(img: Immagine, misura: Misura) {
  const W = img.width,
    H = img.height;
  const X = (f: number) => f * W,
    Y = (f: number) => f * H;
  const px = (x: number, y: number): Rgb => {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    return [img.data[i], img.data[i + 1], img.data[i + 2]];
  };
  // gli accordi: dentro ogni barra, l'inchiostro è ciò che si stacca dal colore della barra (scritta bianca su
  // una barra scura o scura su una chiara); oltre la fine della barra, ciò che si stacca dallo sfondo
  const tr = (misura.traccia ?? []).filter((t) => t.sx >= 0);
  const inizio = tr.length ? [...tr.map((t) => t.sx)].sort((a, b) => a - b)[Math.floor((tr.length - 1) / 2)] : -1;
  const alte = tr.map((t) => t.giu - t.su).sort((a, b) => a - b);
  const alta = alte.length ? alte[Math.floor((alte.length - 1) / 2)] : 0;
  const accordi = tr.map((t) => {
    // il colore della barra: il più comune su due righe a metà altezza (la scritta ha tratti sottili, fra un
    // tratto e l'altro c'è la barra)
    const conta = new Map<string, { c: Rgb; n: number }>();
    for (const f of [0.3, 0.5, 0.7])
      for (let x = inizio + 4; x < Math.max(inizio + 6, t.dx - 4); x++) {
        const c = px(x, t.su + alta * f);
        const k = c.map((v) => v >> 3).join();
        const e = conta.get(k);
        if (e) e.n++;
        else conta.set(k, { c, n: 1 });
      }
    const barra = [...conta.values()].sort((a, b) => b.n - a.n)[0]?.c ?? px(inizio + 6, t.su + alta / 2);
    const fondo = px(X(0.93), t.su + alta / 2);
    // la grana della compressione e i bordi arrotondati non sono scritta: conta solo ciò che si stacca molto
    const inchiostro = (x: number, y: number) => {
      if (Math.abs(x - t.dx) <= 4) return 0;
      const c = px(x, y);
      const rif = x < t.dx ? barra : fondo;
      return Math.max(0, Math.min(255, (diff(c, rif) - 70) * 2.5));
    };
    return ritaglio(img, inizio + 8, t.su + alta * 0.12, X(0.94), t.su + alta * 0.88, 2, inchiostro);
  });
  /* la cartolina scende quando il nome va a capo: le zone si ancorano alla prima barra degli accordi (che di
     solito sta a 0,19 del lato) */
  const sposta = tr.length ? tr[0].su - Y(0.1905) : 0;
  const Z = (f: number) => Math.min(H, Y(f) + sposta);
  return {
    testata: bande(img, X(0.03), 0, X(0.84), Z(0.112)).map((b) => ({ alta: b.giu - b.su, img: ritaglio(img, X(0.03), b.su - 4, X(0.84), b.giu + 5, 2) })),
    // il voto: solo l'inchiostro scuro e grigio (le stelle sono gialle)
    voto: ritaglio(img, X(0.04), Z(0.535), X(0.4), Z(0.615), 2, (x, y) => {
      const c = px(x, y);
      const l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > 70 ? 0 : Math.max(0, Math.min(255, (190 - l) * 2.2));
    }),
    // per i voti tra parentesi, la stessa zona così com'è
    voti: ritaglio(img, X(0.04), Z(0.535), X(0.4), Z(0.615), 2),
    profilo: ritaglio(img, X(0.41), Z(0.5), X(0.95), Z(0.62), 2),
    note: ritaglio(img, X(0.05), Z(0.62), X(0.37), Z(0.925), 2),
    accordi
  };
}

/** Le righe di testo di una zona: le file di pixel dove c'è inchiostro (più scuro dello sfondo della fila). */
function bande(img: Immagine, x0: number, y0: number, x1: number, y1: number) {
  x0 = Math.round(x0);
  x1 = Math.round(x1);
  const piene: boolean[] = [];
  for (let y = Math.round(y0); y < Math.round(y1); y++) {
    const l: number[] = [];
    for (let x = x0; x < x1; x += 2) {
      const i = (y * img.width + x) * 4;
      l.push(0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2]);
    }
    const fondo = [...l].sort((a, b) => a - b)[Math.floor(l.length * 0.6)];
    piene.push(l.filter((v) => v < fondo - 45).length >= 2);
  }
  const out: { su: number; giu: number }[] = [];
  piene.forEach((p, i) => {
    if (!p) return;
    const y = i + Math.round(y0);
    const u = out[out.length - 1];
    if (u && y - u.giu <= 1) u.giu = y;
    else out.push({ su: y, giu: y });
  });
  return out.filter((b) => b.giu - b.su >= 7);
}

// ── dal testo letto ai campi ──

const lettere = /[A-Za-zÀ-ÿ]/;

/** Nome, marchio e genere dalle righe della testata (dall'alto, con la loro altezza in pixel). Il titolo è fatto
    delle righe alte (va a capo se è lungo); sotto, il marchio e il genere. */
export function capisciTestata(rs: { testo: string; alta: number }[], marchiNoti: readonly string[] = []) {
  rs = rs.map((r) => ({ ...r, testo: pulisci(r.testo) })).filter((r) => lettere.test(r.testo));
  const genereRiga = rs.find((r) => /\b(da\s*uomo|da\s*donna|unisex)\b/i.test(r.testo) || piuVicina(r.testo, ["da uomo", "da donna", "unisex"]));
  const g = norm(genereRiga?.testo ?? "");
  const genere: Scritte["genere"] = /uomo|uom/.test(g) ? "uomo" : /donna|donn/.test(g) ? "donna" : /unisex|unise/.test(g) ? "unisex" : "";
  const altre = rs.filter((r) => r !== genereRiga);
  const max = Math.max(0, ...altre.map((r) => r.alta));
  const titolo = altre.filter((r) => r.alta >= max * 0.7);
  const dopo = altre.filter((r) => r.alta < max * 0.7);
  const letto = dopo[0]?.testo ?? "";
  // un marchio già nel catalogo, scritto uguale o con «Perfumes» in più, si scrive come nel catalogo
  const marchio =
    marchiNoti.find((m) => norm(letto) === norm(m)) ??
    marchiNoti.find((m) => norm(m).length >= 4 && norm(letto).startsWith(norm(m)) && /^(perfumes?|parfums?|fragrances?|paris|milano)$/.test(norm(letto).slice(norm(m).length))) ??
    piuVicina(letto, marchiNoti, 7) ?? // prudente: «Emporio Armani» non è «Giorgio Armani»
    letto;
  return { ...nomeEConcentrazione(titolo.map((r) => r.testo).join(" "), marchio), marchio, genere };
}

const CONC_NEL_NOME: [RegExp, string][] = [
  [/\s+extrait de parfum\b/i, "Extrait"],
  [/\s+eau de parfum\b/i, "EDP"],
  [/\s+eau de toilette\b/i, "EDT"],
  [/\s+eau de cologne\b/i, "EDC"],
  [/\s+parfum$/i, "Parfum"]
];
/** Fragrantica scrive il nome col marchio dentro e la concentrazione («Prada L'Homme Intense», «Gentleman Eau de
    Parfum Reserve Privée»); nel catalogo il nome è senza («L'Homme Intense», «Gentleman Réserve Privée») e la
    concentrazione va a parte. */
export function nomeEConcentrazione(titolo: string, marchio: string) {
  let nome = titolo.replace(/\s+/g, " ").trim(),
    conc = "";
  for (const [re, c] of CONC_NEL_NOME)
    if (re.test(nome)) {
      nome = nome.replace(re, "").replace(/\s+/g, " ").trim();
      conc = c;
      break;
    }
  if (marchio) {
    const parole = nome.split(" "),
      m = marchio.trim().split(/\s+/).map(norm);
    for (let i = 0; i + m.length <= parole.length; i++)
      if (m.every((w, j) => norm(parole[i + j]) === w) && parole.length > m.length) {
        parole.splice(i, m.length);
        nome = parole.join(" ");
        break;
      }
  }
  return { nome, conc };
}

/** Voto (il numero accanto alle stelle) e voti (il numero fra parentesi). */
export function capisciVoto(l: Letto) {
  const t = l.testo.replace(/\s+/g, " ");
  const v = t.match(/([1-5])\s?[.,·]\s?(\d{1,2})/);
  const voto = v ? Number(v[1] + "." + v[2]) : null;
  const p = t.match(/\(\s*([\d.,\s]{1,9})\s*\)/) || t.match(/\(\s*([\d.,]{1,9})/) || t.replace(v?.[0] ?? "", " ").match(/(\d[\d.,]{1,8})/);
  const voti = p ? Number(p[1].replace(/[^\d]/g, "")) || null : null;
  return { voto: voto && voto >= 1 && voto <= 5 ? voto : null, voti };
}

/** Durata in ore («7 h Longevità») e scia («Forte Scia»). */
export function capisciProfilo(l: Letto) {
  const t = l.testo.replace(/\s+/g, " ");
  const d = t.match(/(\d{1,2})\s*h\b/i) || t.match(/(\d{1,2})\s*[hn]\s*Long/i);
  const durata = d ? Number(d[1]) : null;
  let scia = "";
  for (const w of t.split(/[^A-Za-zÀ-ÿ]+/)) {
    const v = piuVicina(w, SCIE);
    if (v && norm(w).length >= 4) {
      scia = v === "Intima" ? "Intimo" : v === "Moderata" ? "Moderato" : v; // come nel catalogo
      break;
    }
  }
  return { durata: durata && durata > 0 && durata < 30 ? durata : null, scia };
}

/** Il nome scritto in una barra degli accordi. */
export function capisciAccordo(l: Letto, noti: readonly string[] = ACCORDI_NOTI) {
  const t = pulisci(l.testo.split("\n").sort((a, b) => b.trim().length - a.trim().length)[0] ?? "");
  const parole = t.split(" ").filter((w) => lettere.test(w) && (w.length > 1 || /^[A-Z]/.test(w)));
  const letto = parole.join(" ");
  return piuVicina(letto, noti) ?? (letto.length >= 3 ? letto : "");
}

/** Le note sotto le icone: tre colonne; un nome lungo va a capo nella stessa colonna. */
export function capisciNote(l: Letto, larghezza: number, noti: readonly string[] = []) {
  // un nome troppo lungo la cartolina lo tronca coi puntini («Legno di Agar...»): si tolgono
  const ps = l.parole
    .map((p) => {
      const t = p.testo.trim();
      return { ...p, testo: t.replace(/(\.{2,}|…)$/, ""), tronca: /(\.{2,}|…)$/.test(t) };
    })
    .filter(
      (p) =>
        p.conf >= (p.tronca ? 30 : 45) &&
        (/^[A-Za-zÀ-ÿ'’-]{3,}$/.test(p.testo) ||
          /^(di|de|da|la|le|du|al|of)$/i.test(p.testo) ||
          /^d['’][A-Za-zÀ-ÿ]+$/.test(p.testo)) && // «Olibano (Incenso)»: il secondo nome fra parentesi resta fuori
        !/^fragrantica$/i.test(p.testo)
    );
  if (!ps.length) return [];
  // via la parola «note» in cima al riquadro
  const minY = Math.min(...ps.map((p) => p.y0));
  const parole = ps.filter((p) => !(/^note$/i.test(p.testo) && p.y0 - minY < 10));
  const hs = parole.map((p) => p.y1 - p.y0).sort((a, b) => a - b);
  const h = hs[Math.floor(hs.length / 2)] || 20;
  const col = (p: Parola) => Math.max(0, Math.min(2, Math.floor((((p.x0 + p.x1) / 2) / larghezza) * 3)));
  const etichette: { col: number; y0: number; y1: number; parole: (typeof parole)[number][] }[] = [];
  for (const p of [...parole].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    if (p.y1 - p.y0 > h * 1.8 || p.y1 - p.y0 < h * 0.5) continue; // un pezzo d'icona
    const c = col(p);
    const e = etichette.find((e) => e.col === c && p.y0 - e.y1 < h * 0.9 && p.y0 >= e.y0 - h * 0.5);
    if (e) {
      e.parole.push(p);
      e.y1 = Math.max(e.y1, p.y1);
    } else etichette.push({ col: c, y0: p.y0, y1: p.y1, parole: [p] });
  }
  // in ordine di lettura: per file di icone, poi da sinistra
  const file = [...etichette].sort((a, b) => a.y0 - b.y0);
  const ordinate: typeof etichette = [];
  for (const e of file) if (!ordinate.includes(e)) ordinate.push(...file.filter((f) => !ordinate.includes(f) && Math.abs(f.y0 - e.y0) < h * 1.5).sort((a, b) => a.col - b.col));
  return ordinate
    .map((e) => {
      const testo = e.parole
        .sort((a, b) => (Math.abs(a.y0 - b.y0) < h * 0.5 ? a.x0 - b.x0 : a.y0 - b.y0))
        .map((p) => p.testo)
        .join(" ")
        .replace(/’/g, "'")
        .replace(/\bD'/g, "d'");
      // troncato coi puntini: se una sola nota conosciuta comincia così, è quella
      if (e.parole.some((p) => p.tronca)) {
        const inizio = noti.filter((n) => norm(n).startsWith(norm(testo)));
        if (inizio.length === 1) return inizio[0];
      }
      return piuVicina(testo, noti) ?? testo;
    })
    .filter((t) => t.length >= 3);
}

// ── la grafica nuova (misura-nuova.ts): stesse scritte, altri posti ──

/** Il titolo nuovo: sopra, in piccolo, «NARCISO RODRIGUEZ • DA DONNA»; sotto, il nome in grande. */
export function capisciTestataNuova(rs: { testo: string; alta: number }[], marchiNoti: readonly string[] = []) {
  const separa = /^(.*?)[^A-Za-zÀ-ÿ0-9]*\s(da\s*uomo|da\s*donna|unisex|(?:da|per)\s*uomo\s*e\s*donna)\W*$/i;
  const i = rs.findIndex((r) => separa.test(r.testo.trim()));
  if (i < 0) return capisciTestata(rs, marchiNoti);
  const [, prima, g] = separa.exec(rs[i].testo.trim())!;
  // il marchio è tutto maiuscolo: se non è nel catalogo, si scrive con le iniziali maiuscole
  const marchio = pulisci(prima).toLowerCase().replace(/(^|[\s\-'’&.])([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase());
  const alte = rs.slice(i + 1);
  const max = Math.max(1, ...alte.map((r) => r.alta));
  const genere = /uomo\s*e\s*donna/i.test(g) ? "unisex" : g;
  return capisciTestata([...alte, { testo: marchio, alta: max * 0.5 }, { testo: genere, alta: max * 0.4 }], marchiNoti);
}

/** Voto («3.8 / 5») e voti («1,612 voti») della grafica nuova. */
export function capisciVotoNuovo(l: Letto) {
  const t = l.testo.replace(/\s+/g, " ");
  const v = t.match(/([1-5])\s?[.,]\s?(\d{1,2})\s*\/\s*5/) || t.match(/\b([1-5])\s?[.,]\s?(\d)\b/);
  const n = t.match(/(\d[\d.,]*)\s*vot/i);
  const voto = v ? Number(v[1] + "." + v[2]) : null;
  return { voto: voto && voto <= 5 ? voto : null, voti: n ? Number(n[1].replace(/\D/g, "")) || null : null };
}

/** La percentuale scritta, solo se va d'accordo con la barra misurata: una cifra letta male non passa. */
export function capisciPercento(l: Letto, misurata: number) {
  const m = l.testo.match(/(\d{1,3})\s*%/) || l.testo.match(/(\d{1,3})\D*$/);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) && n <= 100 && Math.abs(n - misurata) <= 2 ? n : null;
}

/** Le note della grafica nuova: nomi in fila sotto le icone, divisi dallo spazio; un nome lungo va a capo sotto. */
export function capisciNoteNuove(l: Letto, noti: readonly string[] = []) {
  const ps = l.parole
    .map((p) => {
      const t = p.testo.trim();
      return { ...p, testo: t.replace(/(\.{2,}|…)$/, ""), tronca: /(\.{2,}|…)$/.test(t) };
    })
    .filter((p) => p.conf >= (p.tronca ? 30 : 45) && /^[A-Za-zÀ-ÿ'’()-]{2,}$/.test(p.testo));
  if (!ps.length) return [];
  const hs = ps.map((p) => p.y1 - p.y0).sort((a, b) => a - b);
  const h = hs[Math.floor(hs.length / 2)];
  // prima le parole di una riga, vicine; poi le righe sotto, se stanno sotto lo stesso nome
  const righe: { x0: number; x1: number; y0: number; y1: number; parole: typeof ps }[] = [];
  for (const p of [...ps].sort((a, b) => a.x0 - b.x0)) {
    const r = righe.find((r) => Math.abs((r.y0 + r.y1) / 2 - (p.y0 + p.y1) / 2) < h * 0.6 && p.x0 - r.x1 < h * 0.7);
    if (r) {
      r.parole.push(p);
      r.x1 = Math.max(r.x1, p.x1);
      r.y1 = Math.max(r.y1, p.y1);
    } else righe.push({ x0: p.x0, x1: p.x1, y0: p.y0, y1: p.y1, parole: [p] });
  }
  const nomi: { x0: number; x1: number; y1: number; parole: typeof ps }[] = [];
  for (const r of righe.sort((a, b) => a.y0 - b.y0)) {
    const centro = (r.x0 + r.x1) / 2;
    const sopra = nomi.find((n) => Math.abs((n.x0 + n.x1) / 2 - centro) < h * 2 && r.y0 - n.y1 < h * 1.2);
    if (sopra) {
      sopra.parole.push(...r.parole);
      sopra.y1 = r.y1;
    } else nomi.push({ x0: r.x0, x1: r.x1, y1: r.y1, parole: [...r.parole] });
  }
  return nomi
    .sort((a, b) => a.x0 - b.x0)
    .map((n) => {
      const testo = n.parole.map((p) => p.testo).join(" ").replace(/’/g, "'");
      if (n.parole.some((p) => p.tronca)) {
        const inizio = noti.filter((x) => norm(x).startsWith(norm(testo)));
        if (inizio.length === 1) return inizio[0];
      }
      return piuVicina(testo, noti) ?? testo;
    })
    .filter((t) => t.length >= 3);
}

type Noti = { accordi?: readonly string[]; note?: readonly string[]; marchi?: readonly string[] };
async function leggiNuova(img: Immagine, misura: Misura, nuova: NonNullable<Misura["nuova"]>, riconosci: Riconosci, noti: Noti): Promise<Scritte> {
  const X = (f: number) => f * img.width;
  const y = nuova.riga; // le zone sotto le barre si contano dalla riga di giorno/notte e stagioni
  const primaBarra = misura.traccia?.[0]?.su ?? X(0.2675);
  const taglia = (x0: number, y0: number, x1: number, y1: number, scala = 2) => ritaglio(img, X(x0), y0, X(x1), y1, scala);

  // la riga del marchio si ferma prima del marchio di Fragrantica, a destra; il titolo è largo quanto la cartolina
  const righe: { testo: string; alta: number }[] = [];
  const fine = primaBarra - X(0.08);
  const sopra = bande(img, X(0.03), 0, X(0.69), fine);
  for (const b of sopra) {
    const grande = b.giu - b.su > X(0.03);
    righe.push({ testo: (await riconosci(taglia(0.03, b.su - 5, grande ? 0.985 : 0.69, b.giu + 6), "riga")).testo, alta: b.giu - b.su });
  }
  const testata = capisciTestataNuova(righe, noti.marchi ?? []);

  const voto = capisciVotoNuovo(await riconosci(taglia(0.18, y - X(0.16), 0.365, y - X(0.08)), "blocco"));
  const durata = capisciProfilo(await riconosci(taglia(0.48, y - X(0.16), 0.655, y - X(0.08)), "blocco")).durata;
  const scia = capisciProfilo(await riconosci(taglia(0.78, y - X(0.16), 0.96, y - X(0.08)), "blocco")).scia;

  const accordiNoti = [...new Set([...(noti.accordi ?? []), ...ACCORDI_NOTI])];
  const accordi: string[] = [];
  for (const a of zone(img, misura).accordi) accordi.push(capisciAccordo(await riconosci(a, "riga"), accordiNoti));

  // le percentuali scritte sopra le barre: valgono se tutte vanno d'accordo con la misura
  const g = misura.stagioniGrezze!;
  const lette: (number | null)[] = [];
  const attese = [g.inverno, g.primavera, g.estate, g.autunno];
  for (const [i, b] of nuova.binari.entries())
    lette.push(capisciPercento(await riconosci(ritaglio(img, b.x1 - X(0.045), y - X(0.047), b.x1 + X(0.004), y - X(0.013), 3), "riga"), attese[i]));
  const buone = lette.every((v) => v !== null) && Math.abs(lette.reduce<number>((s, v) => s + v!, 0) - 100) <= 2;
  const giorno = capisciPercento(await riconosci(taglia(0.155, y - X(0.047), 0.208, y - X(0.013), 3), "riga"), misura.giornoPct ?? -9);

  const note = capisciNoteNuove(await riconosci(taglia(0.02, y + X(0.172), 0.98, img.height), "blocco"), noti.note ?? []);
  return {
    ...testata,
    ...voto,
    durata,
    scia,
    accordi,
    note,
    stagioni: buone ? { inverno: lette[0]!, primavera: lette[1]!, estate: lette[2]!, autunno: lette[3]! } : null,
    giorno
  };
}

/** Tutte le scritte della cartolina. */
export async function leggiCartolina(img: Immagine, misura: Misura, riconosci: Riconosci, noti: { accordi?: readonly string[]; note?: readonly string[]; marchi?: readonly string[] } = {}): Promise<Scritte> {
  if (misura.nuova) return leggiNuova(img, misura, misura.nuova, riconosci, noti);
  const z = zone(img, misura);
  const righeTestata: { testo: string; alta: number }[] = [];
  for (const b of z.testata) righeTestata.push({ testo: (await riconosci(b.img, "riga")).testo, alta: b.alta });
  const testata = capisciTestata(righeTestata, noti.marchi ?? []);
  const voto = { voto: capisciVoto(await riconosci(z.voto, "numeri")).voto, voti: capisciVoto(await riconosci(z.voti, "blocco")).voti };
  const profilo = capisciProfilo(await riconosci(z.profilo, "blocco"));
  const accordiNoti = [...new Set([...(noti.accordi ?? []), ...ACCORDI_NOTI])];
  const accordi: string[] = [];
  for (const a of z.accordi) accordi.push(capisciAccordo(await riconosci(a, "riga"), accordiNoti));
  const note = capisciNote(await riconosci(z.note, "blocco"), z.note.width, noti.note ?? []);
  return { ...testata, ...voto, ...profilo, accordi, note };
}

// ── la piramide da una schermata ──

/** Una schermata pronta per il lettore: in grigi, sfondo bianco pieno (anche in tema scuro), e senza le icone delle
    note. Le icone sono immagini molto più alte delle scritte: dove una colonna di pixel esce dallo sfondo per un
    tratto lungo, è un'icona, e la si cancella (con un po' di margine), così il lettore non ci vede lettere. */
export function preparaSchermata(img: Immagine): Immagine & { icone: Icona[] } {
  const W = img.width,
    H = img.height,
    d = img.data;
  const lum = new Float32Array(W * H),
    tinta = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = d[i * 4],
      g = d[i * 4 + 1],
      b = d[i * 4 + 2];
    lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    tinta[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }
  // lo sfondo: la luminosità più comune
  const conta = new Uint32Array(256);
  for (let i = 0; i < lum.length; i += 7) conta[Math.round(lum[i])]++;
  let fondo = 0;
  for (let v = 1; v < 256; v++) if (conta[v] > conta[fondo]) fondo = v;
  const fuori = (i: number) => Math.abs(lum[i] - fondo) > 28 || tinta[i] > 50;
  // le icone: tratti verticali fuori dallo sfondo più lunghi di una riga di testo
  const lungo = Math.max(24, Math.round(Math.min(W, 1600) * 0.045));
  /* le macchie: una griglia di quadretti (pieni se un quinto dei pixel esce dallo sfondo), unita in pezzi collegati.
     Un pezzo più alto di una riga di testo è un'icona; le parole sono pezzi bassi, staccati dall'icona sopra. */
  const c = Math.max(2, Math.round(lungo / 8));
  const gw = Math.ceil(W / c),
    gh = Math.ceil(H / c);
  const pieno = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) {
      let n = 0,
        tot = 0;
      for (let y = gy * c; y < Math.min(H, gy * c + c); y++)
        for (let x = gx * c; x < Math.min(W, gx * c + c); x++) {
          tot++;
          if (fuori(y * W + x)) n++;
        }
      pieno[gy * gw + gx] = n >= tot * 0.2 ? 1 : 0;
    }
  const pezzo = new Int32Array(gw * gh).fill(-1);
  const riquadri: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (let s = 0; s < gw * gh; s++) {
    if (!pieno[s] || pezzo[s] >= 0) continue;
    const r = { x0: Infinity, x1: -1, y0: Infinity, y1: -1 };
    const pila = [s];
    pezzo[s] = riquadri.length;
    while (pila.length) {
      const q = pila.pop()!;
      const qx = q % gw,
        qy = (q - qx) / gw;
      r.x0 = Math.min(r.x0, qx);
      r.x1 = Math.max(r.x1, qx);
      r.y0 = Math.min(r.y0, qy);
      r.y1 = Math.max(r.y1, qy);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = qx + dx,
            ny = qy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const t = ny * gw + nx;
          if (pieno[t] && pezzo[t] < 0) {
            pezzo[t] = riquadri.length;
            pila.push(t);
          }
        }
    }
    riquadri.push({ x0: r.x0 * c, x1: (r.x1 + 1) * c, y0: r.y0 * c, y1: (r.y1 + 1) * c });
  }
  const icone0 = riquadri.filter((r) => r.y1 - r.y0 >= lungo && r.x1 - r.x0 >= lungo * 0.5 && r.x1 - r.x0 < W * 0.5);
  // via le icone, con un po' di margine (i bordi arrotondati e l'ombra)
  const m = Math.max(2, Math.round(lungo / 10));
  const via = new Uint8Array(W * H);
  for (const r of icone0)
    for (let y = Math.max(0, r.y0 - m); y < Math.min(H, r.y1 + m); y++) via.fill(1, y * W + Math.max(0, r.x0 - m), y * W + Math.min(W, r.x1 + m));
  const scala = Math.max(W, H) < 1400 ? 2 : 1;
  const pronta = ritaglio(img, 0, 0, W, H, scala, (x, y) => {
    const i = y * W + x;
    if (via[i]) return 0;
    // il testo si stacca dallo sfondo (più chiaro in tema scuro, più scuro in tema chiaro)
    return Math.max(0, Math.min(255, (Math.abs(lum[i] - fondo) - 20) * 2.2));
  });
  // le icone nelle coordinate dell'immagine pronta (ingrandita, col margine bianco di ritaglio)
  const M = 8 * scala;
  const icone = icone0.map((r) => ({ x: ((r.x0 + r.x1) / 2) * scala + M, y0: r.y0 * scala + M, y1: r.y1 * scala + M }));
  return { ...pronta, icone };
}

/** Un'icona di una nota: il centro e l'altezza (per mettere ogni nome sotto la sua). */
export interface Icona {
  x: number;
  y0: number;
  y1: number;
}

/** I titoli dei livelli: «Note di testa / cuore / fondo», «Note di apertura / centrali / di base», Top / Middle / Base. */
const TITOLI: [keyof Note, RegExp][] = [
  ["testa", /^(testa|apertura|top|head)$/i],
  ["cuore", /^(cuore|centrali|centrale|middle|heart)$/i],
  ["fondo", /^(fondo|base)$/i]
];
const NON_NOTE = /^(note|notes|di|de|of|piramide|olfattiva|pyramid|perfume|fragrance|vota|voti|mostra|tutte|accordi|principali)$/i;

/** Le note di una schermata della piramide: i titoli dicono il livello; sotto, i nomi delle note (sotto le icone,
    più d'uno sulla stessa riga, a volte su due righe). Senza titoli, tutte nel cuore. */
export function capisciPiramide(l: Letto, noti: readonly string[] = [], icone: readonly Icona[] = []): Note {
  const ps = l.parole
    .map((p) => ({ ...p, testo: p.testo.trim().replace(/[.,;:]+$/, "") }))
    .filter(
      (p) =>
        // le icone sono già cancellate: una parola pulita con l'iniziale maiuscola si tiene anche se il lettore è incerto
        (p.conf >= 40 || (p.conf >= 20 && /^[A-ZÀ-Ý][a-zà-ÿ'’]{3,}$/.test(p.testo))) &&
        (/^[A-Za-zÀ-ÿ'’-]{3,}$/.test(p.testo) || /^(di|de|da|la|le|al|of|du)$/i.test(p.testo) || /^d['’][A-Za-zÀ-ÿ]+$/.test(p.testo))
    );
  const hs = ps.map((p) => p.y1 - p.y0).sort((a, b) => a - b);
  const h = hs[Math.floor(hs.length / 2)] || 20;
  // le parole in righe (stessa altezza), ogni riga da sinistra a destra
  const righe: { y0: number; y1: number; parole: typeof ps }[] = [];
  for (const p of [...ps].sort((a, b) => a.y0 - b.y0)) {
    if (p.y1 - p.y0 > h * 1.8 || p.y1 - p.y0 < h * 0.45) continue; // un pezzo d'icona
    const c = (p.y0 + p.y1) / 2;
    const r = righe.find((r) => c > r.y0 && c < r.y1);
    if (r) {
      r.parole.push(p);
      r.y0 = Math.min(r.y0, p.y0);
      r.y1 = Math.max(r.y1, p.y1);
    } else righe.push({ y0: p.y0, y1: p.y1, parole: [p] });
  }
  righe.sort((a, b) => a.y0 - b.y0);
  // i titoli: le righe con «note» e un nome di livello
  const titoli: { y: number; livello: keyof Note }[] = [];
  const nomi: typeof righe = [];
  for (const r of righe) {
    r.parole.sort((a, b) => a.x0 - b.x0);
    const livello = r.parole.map((p) => TITOLI.find(([, re]) => re.test(p.testo))?.[0]).find(Boolean);
    if (livello && r.parole.length <= 4) titoli.push({ y: r.y0, livello });
    else nomi.push(r);
  }
  /* lo spazio che separa due note sulla stessa riga: gli spazi fra le parole di un nome sono corti e simili, quelli
     fra due note più lunghi. Dal più corto in su, la soglia sta al primo salto netto (×1,3) fra uno spazio e il
     successivo; se non c'è, tre quarti dell'altezza di una riga. Le righe dei titoli (lettere spaziate) non contano. */
  const spazi = nomi
    .flatMap((r) => r.parole.map((p, i, v) => (i ? p.x0 - v[i - 1].x1 : -1)))
    .filter((g) => g > h * 0.15 && g < h * 3)
    .sort((a, b) => a - b);
  let soglia = h * 0.75;
  for (let i = 1; i < spazi.length; i++) {
    const t = (spazi[i] + spazi[i - 1]) / 2;
    if (spazi[i] / spazi[i - 1] >= 1.3 && t > h * 0.3 && t < h * 1.1) {
      soglia = t;
      break;
    }
  }
  const etichette: { x0: number; x1: number; y0: number; y1: number; testo: string }[] = [];
  for (const r of nomi) {
    /* sulla stessa riga, quale parola va con quale nota: se sopra la riga ci sono le icone, ogni parola va con l'icona
       più vicina (il nome sta centrato sotto la sua); se no, uno spazio largo separa due note */
    const sopra = icone.filter((i) => r.y0 - i.y1 > -h * 0.5 && r.y0 - i.y1 < h * 3);
    const diChi = (p: Parola) =>
      sopra.length ? sopra.reduce((m, i, k) => (Math.abs(i.x - (p.x0 + p.x1) / 2) < Math.abs(sopra[m].x - (p.x0 + p.x1) / 2) ? k : m), 0) : -1;
    let e: (typeof etichette)[number] | null = null;
    let di = -2;
    for (const p of r.parole) {
      const k = diChi(p);
      if (e && (sopra.length ? k === di : p.x0 - e.x1 < soglia)) {
        e.testo += " " + p.testo;
        e.x1 = p.x1;
        e.y1 = Math.max(e.y1, p.y1);
      } else {
        e = { x0: p.x0, x1: p.x1, y0: r.y0, y1: r.y1, testo: p.testo };
        etichette.push(e);
      }
      di = k;
    }
  }
  // la seconda riga di un nome lungo: subito sotto, centrata sulla stessa colonna
  const unite: typeof etichette = [];
  for (const e of etichette) {
    const sopra = unite.find(
      (u) => e.y0 - u.y1 >= -2 && e.y0 - u.y1 < h * 0.7 && Math.abs((e.x0 + e.x1) / 2 - (u.x0 + u.x1) / 2) < Math.max(u.x1 - u.x0, e.x1 - e.x0) * 0.6
    );
    if (sopra && !titoli.some((t) => t.y > sopra.y0 && t.y < e.y0)) {
      sopra.testo += " " + e.testo;
      sopra.y1 = e.y1;
    } else unite.push({ ...e });
  }
  const out: Note = { testa: [], cuore: [], fondo: [] };
  for (const e of unite.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
    const testo = e.testo.replace(/’/g, "'").trim();
    if (testo.length < 3 || testo.split(" ").every((w) => NON_NOTE.test(w))) continue;
    const livello = [...titoli].reverse().find((t) => t.y < e.y0)?.livello ?? (titoli.length ? null : "cuore");
    if (!livello) continue; // sopra il primo titolo: non è la piramide
    const nota = piuVicina(testo, noti) ?? testo;
    if (!out[livello].includes(nota)) out[livello].push(nota);
  }
  return out;
}

/** Le parole di Tesseract (blocks ▸ paragraphs ▸ lines ▸ words) in un elenco semplice. */
export function daTesseract(data: {
  text?: string;
  blocks?: { paragraphs: { lines: { words: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }[] }[] }[] }[] | null;
}): Letto {
  const parole: Parola[] = [];
  for (const b of data.blocks ?? [])
    for (const p of b.paragraphs)
      for (const l of p.lines) for (const w of l.words) parole.push({ testo: w.text, conf: w.confidence, ...w.bbox });
  return { testo: data.text ?? "", parole };
}
