import type { Profumo } from "./tipi";
import { STAGIONI, adesso, eCampione, eFinito, oggiISO, pesoAccordo, somiglianza, voto, type NomeStagione } from "./profumo";
import { finestraMeteo, piove, type Finestra, type Meteo } from "./meteo";

/* Consigliami: il punteggio di js/consigliami.js (candidatiOggi e i suoi aiutanti), riscritto riga per riga, e dal
   18/12 il «motore equilibrato» (scelta dell'utente, analisi nel doc di Consigliami): la stagione guarda anche il picco
   del profumo (un «tutto l'anno» non prende più zero), il tono della situazione (sobrio, energico,
   sport) e, in delGiorno, i quasi pari a rotazione con la data e cinque diversi tra loro.
   Le regole (scelte dell'utente): prima la stagione col meteo, poi l'occasione, poi, poco, giorno o sera. Il diario, i
   voti personali e (dal 27/12) il voto in stelle di Fragrantica non entrano nel punteggio. L'ufficio non esclude: dosa.
   Nessuna memoria: la rotazione dipende solo dalla data. Boccette e campioni insieme.
   `classico: true` rifà il punteggio di prima: lo usa strumenti/prima-dopo.mjs (confronto con l'app di prima) ed è la
   via di ritorno. Il prima/dopo del motore nuovo è strumenti/motore-equilibrato.mjs.
   Lo usa anche il ponte per CheMetto (ponte/outfit.ts, prova: strumenti/prova-outfit.mjs).
   Niente React qui dentro: lo script del prima/dopo lo carica in Node. */

export type Occasione = "ufficio" | "quotidiano" | "appuntamento" | "formale" | "casa" | "festivita" | "palestra";
export type Quando = "oggi" | "stasera" | "domani";
/** Il tono di una situazione (situazioni.ts): sobrio (funerale, colloquio…), energico (discoteca, festa…), sport. */
export type Tono = "sobrio" | "energico" | "sport";

export const OCCASIONI: [Occasione, string][] = [
  ["ufficio", "Ufficio"],
  ["quotidiano", "Quotidiano"],
  ["appuntamento", "Appuntamento"],
  ["formale", "Formale"],
  ["casa", "In casa"],
  ["festivita", "Festività"],
  ["palestra", "Palestra"]
];
export const eOccasione = (x: unknown): x is Occasione => OCCASIONI.some(([k]) => k === x);

/** A che ora, domani, si mette il profumo per quell'occasione. */
export const ORA_PER_OCCASIONE: Record<Occasione, number> = {
  ufficio: 8, quotidiano: 9, casa: 10, palestra: 18, appuntamento: 19, formale: 19, festivita: 19
};

/** Dopo la mezzanotte «Oggi» è la giornata che comincia (scelta dell'utente, 30/12): finché non sono le 8 il profumo si
    sceglie per quando si esce, non per quell'ora. Dalle 8 in poi «Oggi» è adesso. Vale anche per CheMetto (ponte/outfit.ts). */
export const INIZIO_GIORNATA = 8;
export const primaDellaGiornata = (d = new Date()) => d.getHours() < INIZIO_GIORNATA;
export function inizioOggi(d = new Date()): Date {
  const da = new Date(d);
  if (primaDellaGiornata(da)) da.setHours(INIZIO_GIORNATA, 0, 0, 0);
  return da;
}

/** Da quando il profumo starà sulla pelle. «Stasera» è una scelta nuova rispetto all'app di oggi:
    oggi alle 19, o adesso se è già più tardi. Il punteggio poi è lo stesso. */
export function inizioPer(quando: Quando | Date, occ: Occasione): Date {
  if (quando instanceof Date) return quando; // un giorno preciso (il piano della settimana, col Diario)
  const d = new Date();
  if (quando === "oggi") return inizioOggi(d);
  if (quando === "stasera") {
    if (d.getHours() < 19) d.setHours(19, 0, 0, 0);
    return d;
  }
  d.setDate(d.getDate() + 1);
  d.setHours(ORA_PER_OCCASIONE[occ] ?? 9, 0, 0, 0);
  return d;
}

/** Un giorno più in là di domani (AAAA-MM-GG, scelto in Consigliami): all'ora dell'occasione, come «Domani». */
export function giornoPer(iso: string, occ: Occasione): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, ORA_PER_OCCASIONE[occ] ?? 9, 0, 0, 0);
}
/** L'occasione più probabile di un giorno più in là: feriale ufficio, altrimenti quotidiano (come «Domani»). */
export function occasioneDelGiorno(iso: string): Occasione {
  const [y, m, d] = iso.split("-").map(Number);
  const g = new Date(y, m - 1, d).getDay();
  return g >= 1 && g <= 5 ? "ufficio" : "quotidiano";
}

/** L'occasione più probabile: domani feriale ufficio, altrimenti quotidiano; la sera del venerdì e del
    sabato un appuntamento, le altre sere in casa; di giorno ufficio nei feriali. */
export function occasioneProbabile(quando: Quando, meteo: Meteo | null = null): Occasione {
  if (quando === "domani") {
    const g = (new Date().getDay() + 1) % 7;
    return g >= 1 && g <= 5 ? "ufficio" : "quotidiano";
  }
  const a = adesso(quando === "stasera" ? inizioPer("stasera", "casa") : inizioOggi(), meteo),
    g = a.giorno,
    feriale = g >= 1 && g <= 5;
  if (a.momento === "sera") return g === 5 || g === 6 ? "appuntamento" : "casa";
  return feriale ? "ufficio" : "quotidiano";
}

const durataSullaPelle = (p: Profumo) => Math.min(p.longevita || 6, 12);

// ── quanto è denso: la parte calda degli accordi (dolce, cuoio-tabacco, spezie e ambra) ──
const FAMIGLIA_ACCORDO: Record<string, string[]> = {
  acqua: ["Marino", "Acquatico", "Minerale", "Salato", "Ozonico", "Fresco"],
  bosco: ["Aromatico", "Legnoso", "Verde", "Terroso", "Lavanda", "Muschiato", "Muschio Vegetale", "Cannabis"],
  agrume: ["Agrumato", "Fruttato"],
  spezia: ["Speziato Fresco", "Speziato Caldo", "Ambra", "Cannella", "Balsamico"],
  cipria: ["Talcato", "Iris", "Violetta", "Rosa", "Floreale Bianco"],
  dolce: ["Vanigliato", "Dolce", "Cocco", "Caffè", "Rum", "Whisky", "Mielato"],
  fumo: ["Cuoiato", "Fumoso", "Animalico", "Tabacco", "Oud"]
};
const RAGGI = ["acqua", "agrume", "bosco", "spezia", "fumo", "dolce", "cipria"];
const famigliaDi = (() => {
  const m: Record<string, string> = {};
  for (const f in FAMIGLIA_ACCORDO) FAMIGLIA_ACCORDO[f].forEach((a) => (m[a.toLowerCase()] = f));
  return (a: string) => m[String(a).toLowerCase()];
})();
export function profiloAccordi(p: Profumo) {
  const q: Record<string, number> = {};
  RAGGI.forEach((k) => (q[k] = 0));
  let tot = 0;
  (p.accordi || []).forEach((a, i) => {
    const f = famigliaDi(a);
    if (!f) return;
    const w = pesoAccordo(p, i);
    q[f] += w;
    tot += w;
  });
  if (tot) for (const k in q) q[k] /= tot;
  return q;
}
const densita = (p: Profumo) => {
  const q = profiloAccordi(p);
  return q.dolce + q.fumo + q.spezia;
};

/* La temperatura entra nella stagione (sotto, stagioneDelMomento). Qui restano le due cose che la
   stagione non dice: il caldo umido, che rende pesante un orientale denso, e la pioggia, con cui legni
   e resine rendono meglio. */
function effettoMeteo(p: Profumo, f: Finestra | null) {
  if (!f) return { s: 0, perche: "", contro: "", pesa: false };
  const densi = densita(p) >= 0.45;
  let s = 0,
    perche = "",
    contro = "";
  if (f.max >= 24 && f.umid >= 70 && densi) {
    s -= 1.5;
    contro = `con ${f.max}° e aria umida un denso pesa`;
  }
  if (f.pioggia !== null && p.accordi.some((a) => /Legnoso|Terroso|Fumoso|Ambra|Balsamico/.test(a))) {
    s += 1;
    perche = `pioggia dalle ${f.pioggia}: legni e resine rendono bene`;
  }
  return { s, perche, contro, pesa: !!contro };
}

// ── la stagione, criterio principale ──────────────────────────────────────
/* Quanto un profumo è «di stagione»: i voti per stagione di Fragrantica confrontati con la stagione del
   momento, che nasce dal calendario sfumato e dalla temperatura percepita nelle ore in cui sarà addosso.
   Primavera e autunno hanno le stesse temperature: li distingue il calendario. Senza meteo vale il calendario. */
function quoteStagioni(p: Profumo): Record<NomeStagione, number> {
  // come nell'app di oggi: un valore che manca vale 0
  const v = STAGIONI.map((k) => Math.max(0, +(p.stagioni ? p.stagioni[k] : 0) || 0)),
    t = v.reduce((a, b) => a + b, 0);
  return Object.fromEntries(STAGIONI.map((k, i) => [k, t ? v[i] / t : 0.25])) as Record<NomeStagione, number>;
}
function stagioneDelMomento(da: Date, f: Finestra | null): { w: Record<NomeStagione, number>; T: number | null } {
  const g = Math.floor((da.getTime() - new Date(da.getFullYear(), 0, 0).getTime()) / 864e5),
    centri = { inverno: 20, primavera: 110, estate: 201, autunno: 293 };
  const cal = {} as Record<NomeStagione, number>;
  STAGIONI.forEach((k) => {
    let d = Math.abs(g - centri[k]);
    d = Math.min(d, 365 - d);
    cal[k] = Math.max(0, 1 - d / 91);
  });
  const norm = (o: Record<NomeStagione, number>) => {
    const t = STAGIONI.reduce((a, k) => a + o[k], 0) || 1;
    STAGIONI.forEach((k) => (o[k] /= t));
    return o;
  };
  norm(cal);
  if (!f) return { w: cal, T: null };
  const T = f.media,
    temp = { inverno: Math.max(0, 1 - Math.abs(T - 4) / 7), estate: Math.max(0, 1 - Math.abs(T - 26) / 7), primavera: 0, autunno: 0 };
  const mite = Math.max(0, 1 - Math.abs(T - 15) / 7);
  // la mezza stagione la decide il calendario: primavera o autunno
  const verso = cal.primavera + cal.estate >= cal.autunno + cal.inverno ? "primavera" : "autunno";
  temp.primavera = verso === "primavera" ? mite : 0;
  temp.autunno = verso === "autunno" ? mite : 0;
  if (T <= -3) temp.inverno = 1;
  if (T >= 33) temp.estate = 1;
  norm(temp);
  const kt = f.incerto ? 0.35 : 0.6,
    w = {} as Record<NomeStagione, number>;
  STAGIONI.forEach((k) => (w[k] = (1 - kt) * cal[k] + kt * temp[k]));
  return { w: norm(w), T };
}
/** Senza previsione oraria (posizione mai data, o rete assente) vale il meteo di adesso, solo per oggi e non di notte
    (prima delle 8 si sceglie per la giornata: allora conta il calendario). */
function finestraPer(p: Profumo, da: Date, quando: Quando | Date, meteo: Meteo | null): Finestra | null {
  let f = finestraMeteo(meteo, da, durataSullaPelle(p));
  // oltre i tre giorni e mezzo la previsione è meno affidabile: la temperatura pesa meno del calendario
  if (f && da.getTime() - Date.now() > 3.5 * 864e5) f = { ...f, incerto: true };
  if (f || quando !== "oggi" || primaDellaGiornata()) return f;
  const m = adesso(new Date(), meteo).meteo;
  if (!m) return null;
  return {
    ore: [], max: m.percepita, min: m.percepita, media: m.percepita, umid: m.umidita,
    oraMax: da.getHours(), oraMin: da.getHours(), pioggia: piove(m) ? da.getHours() : null,
    dalle: da.getHours(), alle: da.getHours()
  };
}

export const FRASE_OCCASIONE: Record<Occasione, string> = {
  ufficio: "va bene in ufficio", quotidiano: "è da tutti i giorni", appuntamento: "è fatto per un appuntamento",
  formale: "regge un'occasione formale", casa: "è piacevole da tenere in casa", festivita: "ha il tono giusto per una festa",
  palestra: "è abbastanza leggero per la palestra"
};
const DA_OCCASIONE: Record<Occasione, string> = {
  ufficio: "da ufficio", quotidiano: "da tutti i giorni", appuntamento: "da appuntamento", formale: "da occasione formale",
  casa: "da casa", festivita: "da festa", palestra: "da palestra"
};
const DOSATO_PER: Record<Occasione, string> = {
  ufficio: "in ufficio", quotidiano: "di giorno", appuntamento: "a un appuntamento", formale: "in un'occasione formale",
  casa: "in casa", festivita: "a una festa", palestra: "in palestra"
};

export interface Candidato {
  p: Profumo;
  /** il punteggio: più alto, più consigliato */
  s: number;
  /** le ore sulla pelle, se c'è il meteo */
  f: Finestra | null;
  pro: string[];
  contro: string[];
  /** il punteggio del giorno (delGiorno): s più il giro della rotazione, meno la somiglianza con chi è già tra i
      cinque, mai più alto di quello di chi sta sopra. Solo per ordinare; manca fuori da delGiorno. */
  r?: number;
  /** un consiglio da mandare anche se non è il primo (CheMetto, ponte/outfit.ts): punteggio sopra zero, non fuori
      stagione, in ufficio non da «1 spray sotto i vestiti», non un denso col caldo umido, non molto vistoso dove serve
      discrezione (tono sobrio). Non cambia il punteggio. */
  valido: boolean;
}

export interface Opzioni {
  meteo?: Meteo | null;
  /** vero se il profumo non è mai stato indossato: arriva col Diario (tappa 3). Senza, la frase sul campione da
      provare non compare. Non cambia mai il punteggio. */
  maiIndossato?: (id: number) => boolean;
  /** «Senza filtri» (vedi senzaFiltri): occasione e giorno/sera non contano e non escludono, ma lo si dice nei contro. */
  senzaFiltri?: boolean;
  /** il tono della situazione scelta («Dove vai?» o la situazione di CheMetto) */
  tono?: Tono | null;
  /** il punteggio di prima del motore equilibrato (prima/dopo con l'app di prima, via di ritorno) */
  classico?: boolean;
}

/** Ha i voti di stagione di Fragrantica? (Un profumo appena aggiunto a mano può non averli.) */
export const haStagioni = (p: Profumo) =>
  !!p.stagioni && STAGIONI.reduce((a, k) => a + (Number(p.stagioni![k]) || 0), 0) > 0;

/** Tutti i profumi adatti all'occasione, in ordine: il primo è la scelta. */
export function candidati(profumi: Profumo[], occ: Occasione, quando: Quando | Date, opz: Opzioni = {}): Candidato[] {
  const meteo = opz.meteo ?? null;
  const nuovo = !opz.classico,
    tono = nuovo ? opz.tono ?? null : null;
  const da = inizioPer(quando, occ),
    mo = adesso(da, meteo).momento;
  return profumi
    // un profumo finito (residuo «Finita») è fuori dalla rotazione: qui e, con lo stesso codice, in CheMetto
    .filter((p) => !eFinito(p))
    // un profumo aggiunto senza i voti di stagione (cartolina non letta) aspetta: senza, il punteggio non ha senso
    .filter(haStagioni)
    .filter((p) => opz.senzaFiltri || occ === "ufficio" || p[occ] === "si" || p[occ] === "si-mod")
    .map((p) => {
      const f = finestraPer(p, da, quando, meteo),
        mt = effettoMeteo(p, f);
      // il punteggio e i motivi nascono insieme: ogni voce che sposta la classifica lascia una frase
      const pro: string[] = [],
        contro: string[] = [];
      let s = mt.s,
        valido = !mt.pesa;
      if (opz.senzaFiltri) {
        // niente punti per l'occasione: si dice solo che cosa non torna
        if (occ === "ufficio") {
          if (p.ufficio === "si-mod") contro.push("in ufficio va dosato: 2 spray sul petto");
          else if (p.ufficio !== "si") contro.push("in ufficio solo 1 spray, sotto i vestiti");
        } else if (p[occ] === "si-mod") contro.push(`${DOSATO_PER[occ]} va dosato: uno spray`);
        else if (p[occ] !== "si") contro.push(`non è tra i tuoi profumi ${DA_OCCASIONE[occ]}`);
      } else if (occ === "ufficio") {
        if (p.ufficio === "si") {
          s += 2;
          pro.push("va bene in ufficio: 2–3 spray");
        } else if (p.ufficio === "si-mod") {
          s += 0.5;
          contro.push("in ufficio va dosato: 2 spray sul petto");
        }
        // -3, quanto «fuori stagione»: con -1,5 a 8 gradi un gourmand entrava tra i primi cinque
        else {
          s -= 3;
          valido = false;
          contro.push("in ufficio solo 1 spray, sotto i vestiti");
        }
      } else if (p[occ] === "si") {
        s += 2;
        pro.push(FRASE_OCCASIONE[occ]);
      } else {
        s += 0.5;
        contro.push(`${DOSATO_PER[occ]} va dosato: uno spray`);
      }
      // la stagione: il peso più grande della classifica (da circa -4 a +5)
      const q = quoteStagioni(p),
        sm = stagioneDelMomento(da, f);
      const S = STAGIONI.reduce((a, k) => a + sm.w[k] * q[k], 0);
      // il motore equilibrato: metà quanto è uno specialista della stagione di oggi (come prima), metà quanto oggi è
      // vicino al suo picco. Un profumo con voti alla pari prende un punteggio medio in ogni mese invece di zero;
      // uno fuori stagione resta in fondo. Per lo sport la stagione pesa metà (si suda, si sta al chiuso).
      const picco = Math.max(...STAGIONI.map((k) => q[k])) || 0.25,
        vicino = S / picco;
      s += nuovo ? (tono === "sport" ? 0.5 : 1) * (12 * (S - 0.25) + 5 * (vicino - 0.6)) : 24 * (S - 0.25);
      const suaTop = STAGIONI.reduce((a, k) => (q[k] > q[a] ? k : a)),
        oraTop = STAGIONI.reduce((a, k) => (sm.w[k] > sm.w[a] ? k : a));
      const clima = sm.T !== null && f ? `con ${f.min === f.max ? f.media : f.min + "–" + f.max}° percepiti` : `in ${oraTop}`;
      const quandoSi = (k: string) => (k === "estate" || k === "inverno" ? "d'" : "in ") + k;
      if (S >= 0.3) pro.push(`${clima} è di stagione: su Fragrantica lo portano soprattutto ${quandoSi(suaTop)} (${Math.round(q[suaTop] * 100)}%)`);
      else if (nuovo && picco < 0.32 && vicino >= 0.85) pro.push("lo portano in tutte le stagioni: va bene anche oggi");
      else if (S < 0.2 && tono !== "sport") {
        valido = false;
        contro.push(`${clima} è fuori stagione: su Fragrantica lo portano soprattutto ${quandoSi(suaTop)} (${Math.round(q[suaTop] * 100)}%)`);
      }
      // giorno o sera: conta, ma meno (i profumi stanno tra il 28% e il 72% di giorno: al più 0,7 punti)
      const gp = (p.giornoPct ?? 50) / 100,
        dn = mo === "giorno" ? gp - 0.5 : 0.5 - gp;
      if (!opz.senzaFiltri) s += 3 * dn;
      if (dn >= 0.15) pro.push(mo === "giorno" ? `è da giorno (${Math.round(gp * 100)}% dei voti)` : `è da sera (${Math.round((1 - gp) * 100)}% dei voti)`);
      else if (dn <= -0.15)
        contro.push(mo === "giorno" ? `è più da sera (${Math.round((1 - gp) * 100)}% dei voti)` : `è più da giorno (${Math.round(gp * 100)}% dei voti)`);
      if (mt.perche) pro.push(mt.perche);
      if (mt.contro) contro.push(mt.contro);
      // un campione mai indossato è un'occasione per provarlo: lo si dice, ma la classifica non cambia
      if (eCampione(p) && opz.maiIndossato?.(p.id)) pro.push(`è un campione${p.formatoMl ? ` da ${p.formatoMl} ml` : ""}: buona occasione per provarlo`);
      // il tono della situazione, sui raggi degli accordi (profiloAccordi) e sulla scia
      if (tono) {
        const qa = profiloAccordi(p),
          enorme = p.sillage === "Enorme";
        if (tono === "sobrio") {
          // funerale, colloquio, riunione: meno dolci, fumosi, speziati e scie enormi; iris e legni aiutano
          const meno = 6 * (qa.dolce + qa.fumo) + 3 * qa.spezia + (enorme ? 1.5 : 0) - 1.5 * (qa.cipria + qa.bosco);
          if (meno > 0.8) {
            s -= meno;
            // molto vistoso: resta in classifica, ma CheMetto non lo manda come alternativa
            if (meno > 2) valido = false;
            contro.push("vistoso per l'occasione: meglio qualcosa di più discreto");
          } else if (meno < 0) pro.push("discreto, giusto per l'occasione");
        } else if (tono === "energico") {
          const piu = (enorme || p.sillage === "Forte" ? 0.7 : 0) + 1.5 * (qa.dolce + qa.agrume);
          s += piu;
          if (piu > 1) pro.push("ha la scia giusta per una festa");
        } else {
          const piu = 3 * (qa.acqua + qa.agrume) - 3 * (qa.dolce + qa.fumo);
          s += piu;
          if (piu > 1) pro.push("fresco: giusto per fare sport");
          else if (piu < -1) contro.push("denso per fare sport");
        }
      }
      // il voto in stelle di Fragrantica non conta più (scelta dell'utente del 27/12): resta solo nel punteggio classico
      if (!nuovo) s += ((p.rating || 3.9) - 3.9) * 1.5;
      if (!nuovo && (p.rating ?? 0) >= 4.3) pro.push(`è tra i più amati su Fragrantica (★ ${voto(p.rating!)})`);
      if ((p.longevita ?? 0) >= 9 && (occ === "appuntamento" || occ === "festivita" || occ === "formale"))
        pro.push(`dura ${p.longevita}h: arriva a fine serata`);
      return { p, s, f, pro, contro, valido: valido && s > 0 };
    })
    .sort((a, b) => b.s - a.s);
}

export const maiuscola = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** «Senza filtri» (scelta dell'utente del 30/11): l'alternativa al primo consiglio che non guarda l'occasione, l'ufficio
    e il giorno/sera, ma resta di stagione (la stagione è il criterio principale) e col meteo. Stesso punteggio di
    Consigliami senza le voci dell'occasione e del momento; i contro dicono che cosa non torna. Solo i validi (non
    fuori stagione, non un denso col caldo umido), mai quelli in `escludi` (il primo consiglio). */
export function senzaFiltri(profumi: Profumo[], occ: Occasione, quando: Quando | Date, opz: Opzioni = {}, escludi: number[] = []) {
  return candidati(profumi, occ, quando, { ...opz, senzaFiltri: true }).filter((c) => c.valido && !escludi.includes(c.p.id));
}

/* ── i cinque del giorno (motore equilibrato) ──────────────────────────────
   La classifica di candidati è fissa: a parità di giorno, occasione e meteo vincerebbero sempre gli stessi, anche fra
   profumi a pochi decimi. delGiorno la riordina in testa: chi sta entro FASCIA dal quinto riceve un piccolo giro che
   dipende solo dal seme (la data e la situazione: stesso giorno, stessa classifica, in Sillage e in CheMetto), e chi
   somiglia a uno già scelto (somiglianza, la stessa di «Simili») perde un po'. Chi è davanti di molto resta primo.
   Niente memoria, niente diario. Gli altri restano dopo, nell'ordine di candidati. */
export const FASCIA = 0.8;
const DIVERSI = 1.2;
const giro = (t: string) => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
};
/** Il seme della rotazione: il giorno in cui il profumo starà sulla pelle, l'occasione e il tono. */
export const semeDi = (da: Date, occ: Occasione, tono?: Tono | null) => `${oggiISO(da)}:${occ}:${tono ?? ""}`;
export function delGiorno(lista: Candidato[], seme: string, quanti = 5): Candidato[] {
  if (lista.length <= 1) return lista;
  const soglia = lista[Math.min(quanti, lista.length) - 1].s - FASCIA;
  const gara = lista.filter((c) => c.s > 0 && c.s >= soglia).map((c) => ({ c, v: c.s + FASCIA * giro(`${seme}:${c.p.id}`), w: 0 }));
  const scelti: typeof gara = [];
  while (scelti.length < quanti && gara.length) {
    gara.forEach((x) => (x.w = x.v - (scelti.length ? DIVERSI * Math.max(...scelti.map((y) => somiglianza(x.c.p, y.c.p))) : 0)));
    gara.sort((a, b) => b.w - a.w);
    scelti.push(gara.shift()!);
  }
  // r non sale mai scendendo la lista: chi ordina per r (il pari merito con l'outfit in CheMetto) trova lo stesso ordine
  let ultimo = Infinity;
  return [...scelti.map((x) => ({ c: x.c, w: x.w })), ...lista.filter((c) => !scelti.some((x) => x.c === c)).map((c) => ({ c, w: c.s }))].map(
    ({ c, w }) => ({ ...c, r: (ultimo = Math.min(ultimo, w)) })
  );
}
