import type { Occasione, Tono } from "./consiglio";

/* Le situazioni («Dove vai?»), le stesse di CheMetto (src/lib/situazioni.ts di CheMetto, 29 voci, con gli stessi valori,
   nomi e gruppi) più le due che ha solo Sillage («In casa», «Festività»). Un solo elenco per Consigliami e per il ponte
   (ponte/outfit.ts: la situazione che manda CheMetto diventa l'occasione del punteggio), così le occasioni si scelgono
   allo stesso modo nelle due app. Ognuna dice a quale delle sette occasioni del punteggio corrisponde (consiglio.ts,
   che non cambia) e se è di sera. Solo dati: lo carica anche Node (prove e ponte). */
export type Gruppo = "tempo-libero" | "lavoro" | "sera" | "cerimonie" | "sport";
export type MomentoSit = "giorno" | "sera";

export const GRUPPI: { value: Gruppo; label: string }[] = [
  { value: "tempo-libero", label: "Tempo libero" },
  { value: "lavoro", label: "Lavoro" },
  { value: "sera", label: "La sera" },
  { value: "cerimonie", label: "Cerimonie" },
  { value: "sport", label: "Sport" }
];

export interface Situazione {
  value: string;
  label: string;
  gruppo: Gruppo;
  occasione: Occasione;
  momento: MomentoSit;
  /** il tono (motore equilibrato di consiglio.ts): sobrio, energico o sport; nessuno per le altre */
  tono?: Tono;
}

const s = (value: string, label: string, gruppo: Gruppo, occasione: Occasione, momento: MomentoSit = "giorno"): Situazione => ({
  value,
  label,
  gruppo,
  occasione,
  momento,
  ...(TONI[value] ? { tono: TONI[value] } : {})
});
/* Il tono delle situazioni (scelta dell'utente del 18/12, motore equilibrato): dove serve discrezione, dove si balla,
   dove si fa sport. Le altre non ne hanno. */
const TONI: Record<string, Tono> = {
  funerale: "sobrio", colloquio: "sobrio", riunione: "sobrio", conferenza: "sobrio", battesimo: "sobrio",
  discoteca: "energico", festa: "energico", concerto: "energico",
  sport: "sport", trekking: "sport"
};

export const SITUAZIONI: Situazione[] = [
  s("casual", "Casual", "tempo-libero", "quotidiano"),
  s("uscita", "Uscita", "tempo-libero", "quotidiano"),
  s("pranzo", "Pranzo in famiglia", "tempo-libero", "quotidiano"),
  s("compleanno", "Compleanno", "tempo-libero", "festivita"),
  s("gita", "Gita fuori porta", "tempo-libero", "quotidiano"),
  s("partita", "Partita allo stadio", "tempo-libero", "quotidiano"),
  s("mare", "Giornata al mare", "tempo-libero", "quotidiano"),
  s("casa", "In casa", "tempo-libero", "casa"), // solo Sillage
  s("festivita", "Festività", "tempo-libero", "festivita"), // solo Sillage: Natale, Pasqua, le feste comandate

  s("lavoro", "Lavoro", "lavoro", "ufficio"),
  s("riunione", "Riunione", "lavoro", "ufficio"),
  s("conferenza", "Conferenza o fiera", "lavoro", "ufficio"),
  s("colloquio", "Colloquio", "lavoro", "ufficio"),
  s("cena di lavoro", "Cena di lavoro", "lavoro", "formale", "sera"),

  s("aperitivo", "Aperitivo", "sera", "quotidiano", "sera"),
  s("ristorante", "Cena fuori", "sera", "appuntamento", "sera"),
  s("amici", "Serata tra amici", "sera", "quotidiano", "sera"),
  s("appuntamento", "Appuntamento", "sera", "appuntamento", "sera"),
  s("cinema", "Cinema", "sera", "quotidiano", "sera"),
  s("concerto", "Concerto", "sera", "quotidiano", "sera"),
  s("festa", "Festa", "sera", "festivita", "sera"),
  s("discoteca", "Discoteca", "sera", "festivita", "sera"),
  s("teatro", "Teatro o opera", "sera", "formale", "sera"),
  s("cena elegante", "Cena elegante", "sera", "formale", "sera"),

  s("matrimonio", "Matrimonio", "cerimonie", "formale"),
  s("battesimo", "Battesimo o comunione", "cerimonie", "formale"),
  s("laurea", "Laurea", "cerimonie", "formale"),
  s("funerale", "Funerale", "cerimonie", "formale"),
  s("elegante", "Evento elegante", "cerimonie", "formale"),

  s("sport", "Palestra", "sport", "palestra"),
  s("trekking", "Trekking", "sport", "palestra")
];

const PER_VALORE = new Map(SITUAZIONI.map((x) => [x.value, x]));
/** Le voci vecchie che CheMetto può ancora mandare: «evento» (prima delle situazioni uniche) e «altro». */
const ALIAS: Record<string, string> = { evento: "elegante", altro: "uscita" };

export const situazioneDi = (v: string | null | undefined): Situazione | null => PER_VALORE.get(ALIAS[v ?? ""] ?? v ?? "") ?? null;

/** La situazione che rappresenta un'occasione del punteggio (per i link vecchi con solo `occ=`). */
export const SITUAZIONE_DI_OCCASIONE: Record<Occasione, string> = {
  quotidiano: "casual",
  ufficio: "lavoro",
  appuntamento: "appuntamento",
  formale: "elegante",
  casa: "casa",
  festivita: "festivita",
  palestra: "sport"
};

/** Le pillole veloci di Consigliami, sempre le stesse (nessuna memoria tra un'apertura e l'altra): le altre in «Altro». */
export const VELOCI = ["casual", "lavoro", "appuntamento", "casa", "elegante", "sport"];
