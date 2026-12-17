/* «Aggiungi profumo» da Fragella (api.fragella.com, tramite il ponte con `azione=cerca-fuori`): dal profumo trovato
   al modulo. Fragella riconosce bene il profumo (nome, marchio, concentrazione, piramide, foto) ma dà gli accordi a
   parole («Dominant»), le stagioni come classifica e durata e scia a parole: quei numeri qui diventano **stime**
   (in ambra nella pagina), da rifare con la cartolina di Fragrantica. I nomi inglesi di accordi e note diventano
   quelli italiani di Fragrantica, come nel catalogo; un nome che non si conosce resta com'è.
   Niente React: lo usano anche le prove. */
import type { Profumo } from "../tipi";
import { coloreDa, moduloVuoto, occasioniDa, STAG, type Modulo } from "./proposte";

/** Un profumo come lo manda il ponte (già ridotto, vedi `sintesiFragella` in ponte/ponte.js). */
export interface DaFragella {
  id: string;
  nome: string;
  marchio: string;
  anno: string;
  genere: string;
  conc: string;
  voto: string;
  durata: string;
  scia: string;
  accordi: { nome: string; forza: string }[];
  stagioni: { nome: string; voto: number }[];
  piramide: { testa: string[]; cuore: string[]; fondo: string[] };
  note: string[];
  foto: string;
  fiducia?: string;
}

/** Gli accordi di Fragrantica, dall'inglese all'italiano del sito (gli stessi di ACCORDI_NOTI in scritte.ts). */
const ACCORDI: Record<string, string> = {
  aquatic: "Acquatico", citrus: "Agrumato", alcohol: "Alcolico", aldehydic: "Aldeidato", amber: "Ambra",
  animalic: "Animalico", anis: "Anice", anise: "Anice", aromatic: "Aromatico", balsamic: "Balsamico", gasoline: "Benzina",
  cacao: "Cacao", coffee: "Caffè", camphor: "Canforato", cannabis: "Cannabis", cinnamon: "Cannella", caramel: "Caramello",
  beeswax: "Cera d'api", cherry: "Ciliegia", chocolate: "Cioccolato", coconut: "Cocco", conifer: "Conifere",
  leather: "Cuoiato", sweet: "Dolce", herbal: "Erbaceo", floral: "Floreale", "white floral": "Floreale Bianco",
  "yellow floral": "Floreale Giallo", fresh: "Fresco", nutty: "Frutta Secca", fruity: "Fruttato", smoky: "Fumoso",
  rubber: "Gommoso", iris: "Iris", lactonic: "Lattonico", lavender: "Lavanda", woody: "Legnoso", almond: "Mandorla",
  marine: "Marino", metallic: "Metallico", honey: "Mielato", mineral: "Minerale", musky: "Muschiato",
  mossy: "Muschio Vegetale", oud: "Oud", ozonic: "Ozonico", patchouli: "Patchouli", plastic: "Plastica", rose: "Rosa",
  rum: "Rum", sand: "Sabbia", salty: "Salato", soapy: "Saponoso", "warm spicy": "Speziato Caldo",
  "fresh spicy": "Speziato Fresco", "soft spicy": "Speziato Morbido", tobacco: "Tabacco", powdery: "Talcato",
  earthy: "Terroso", tropical: "Tropicale", tuberose: "Tuberosa", vanilla: "Vanigliato", green: "Verde",
  vetiver: "Vetiver", wine: "Vino", violet: "Violetta", vodka: "Vodka", whiskey: "Whisky", whisky: "Whisky"
};

/** Le note più comuni, dall'inglese all'italiano di Fragrantica (come nel catalogo). */
const NOTE: Record<string, string> = {
  bergamot: "Bergamotto", "calabrian bergamot": "Bergamotto di Calabria", lemon: "Limone", "sicilian lemon": "Limone di Sicilia",
  lime: "Lime", orange: "Arancia", "bitter orange": "Arancia Amara", "blood orange": "Arancia Rossa", mandarin: "Mandarino",
  "mandarin orange": "Mandarino", "green mandarin": "Mandarino Verde", tangerine: "Tangerino", grapefruit: "Pompelmo",
  "pink grapefruit": "Pompelmo Rosa", citron: "Cedro", yuzu: "Yuzu", neroli: "Neroli", petitgrain: "Petitgrain",
  "orange blossom": "Fiore d'Arancio", chinotto: "Chinotto", "citruses": "Agrumi", citrus: "Agrumi",
  "pink pepper": "Pepe Rosa", pepper: "Pepe", "black pepper": "Pepe Nero", "sichuan pepper": "Pepe di Sichuan",
  "timur": "Pepe Timur", cardamom: "Cardamomo", cinnamon: "Cannella", nutmeg: "Noce Moscata", clove: "Chiodi di Garofano",
  cloves: "Chiodi di Garofano", ginger: "Zenzero", saffron: "Zafferano", cumin: "Cumino", coriander: "Coriandolo",
  pimento: "Pimento", allspice: "Pimento", "star anise": "Anice Stellato", anise: "Anice", "spices": "Spezie",
  lavender: "Lavanda", rosemary: "Rosmarino", sage: "Salvia", "clary sage": "Salvia Sclarea", basil: "Basilico",
  mint: "Menta", peppermint: "Menta Piperita", thyme: "Timo", artemisia: "Artemisia", wormwood: "Assenzio",
  geranium: "Geranio", "bourbon geranium": "Geranio Bourbon", violet: "Violetta", "violet leaf": "Foglia di Violetta",
  "violet leaves": "Foglia di Violetta", iris: "Iris", orris: "Iris", "orris root": "Radice di Iris", rose: "Rosa",
  "turkish rose": "Rosa Turca", "bulgarian rose": "Rosa Bulgara", "damask rose": "Rosa Damascena", jasmine: "Gelsomino",
  "jasmine sambac": "Gelsomino Sambac", tuberose: "Tuberosa", "lily-of-the-valley": "Mughetto", "lily of the valley": "Mughetto",
  lily: "Giglio", magnolia: "Magnolia", gardenia: "Gardenia", ylang: "Ylang-Ylang", "ylang-ylang": "Ylang-Ylang",
  heliotrope: "Eliotropio", mimosa: "Mimosa", freesia: "Fresia", peony: "Peonia", orchid: "Orchidea", osmanthus: "Osmanto",
  "orange flower": "Fiore d'Arancio", "white flowers": "Fiori Bianchi", carnation: "Garofano", "lotus": "Loto",
  apple: "Mela", "green apple": "Mela Verde", pear: "Pera", peach: "Pesca", apricot: "Albicocca", plum: "Prugna",
  pineapple: "Ananas", melon: "Melone", raspberry: "Lampone", strawberry: "Fragola", "black currant": "Ribes Nero",
  blackcurrant: "Ribes Nero", cassis: "Ribes Nero", "red berries": "Frutti Rossi", cherry: "Ciliegia", coconut: "Cocco",
  fig: "Fico", "fig leaf": "Foglia di Fico", "passion fruit": "Frutto della Passione", mango: "Mango", lychee: "Litchi",
  "fruity notes": "Note Fruttate", fruits: "Frutti", date: "Dattero", dates: "Datteri", chestnut: "Castagna",
  almond: "Mandorla", "bitter almond": "Mandorla Amara", hazelnut: "Nocciola", pistachio: "Pistacchio",
  vanilla: "Vaniglia", "madagascar vanilla": "Vaniglia del Madagascar", "bourbon vanilla": "Vaniglia Bourbon",
  "tonka bean": "Fava Tonka", tonka: "Fava Tonka", caramel: "Caramello", honey: "Miele", praline: "Pralina",
  chocolate: "Cioccolato", cacao: "Cacao", cocoa: "Cacao", coffee: "Caffè", "coffee bean": "Chicchi di Caffè",
  "toffee": "Toffee", "brown sugar": "Zucchero di Canna", sugar: "Zucchero", milk: "Latte", cream: "Crema",
  rum: "Rum", cognac: "Cognac", whiskey: "Whisky", whisky: "Whisky", tea: "Tè", "black tea": "Tè Nero", "green tea": "Tè Verde",
  "mate": "Erba Mate", tobacco: "Tabacco", "tobacco leaf": "Foglia di Tabacco", leather: "Cuoio", suede: "Pelle Scamosciata",
  sandalwood: "Sandalo", cedar: "Cedro", cedarwood: "Legno di Cedro", "virginia cedar": "Cedro della Virginia",
  "atlas cedar": "Cedro dell'Atlante", vetiver: "Vetiver", "haitian vetiver": "Vetiver di Haiti", patchouli: "Patchouli",
  oud: "Legno di Agar (Oud)", agarwood: "Legno di Agar (Oud)", "agarwood (oud)": "Legno di Agar (Oud)",
  guaiac: "Legno di Guaiaco", "guaiac wood": "Legno di Guaiaco", cashmeran: "Cashmeran", "cashmere wood": "Legno di Cashmere",
  oak: "Quercia", "oak moss": "Muschio di Quercia", oakmoss: "Muschio di Quercia", "forest moss": "Muschio di Quercia",
  moss: "Muschio Vegetale", birch: "Betulla", cypress: "Cipresso", pine: "Pino", fir: "Abete", juniper: "Ginepro",
  "juniper berries": "Bacche di Ginepro", papyrus: "Papiro", "woody notes": "Note Legnose", "driftwood": "Legno Marino",
  amber: "Ambra", ambergris: "Ambra Grigia", ambrette: "Ambretta", "ambrette (musk mallow)": "Ambretta", ambroxan: "Ambroxan",
  "iso e super": "Iso E Super", musk: "Muschio", "white musk": "Muschio Bianco", labdanum: "Labdano",
  benzoin: "Benzoino", incense: "Incenso", olibanum: "Olibano", frankincense: "Olibano", myrrh: "Mirra",
  elemi: "Elemi", styrax: "Storace", opoponax: "Opoponax", resins: "Resine", "balsamic notes": "Note Balsamiche",
  "sea notes": "Note Marine", "marine notes": "Note Marine", "aquatic notes": "Note Acquatiche", "sea salt": "Sale Marino",
  salt: "Sale", "sea water": "Acqua di Mare", calone: "Calone", "mineral notes": "Note Minerali", "green notes": "Note Verdi",
  "spicy notes": "Note Speziate", "ozonic notes": "Note Ozoniche", "water notes": "Note Acquatiche", aldehydes: "Aldeidi",
  "animal notes": "Note Animali", civet: "Zibetto", castoreum: "Castoreo", "hedione": "Hedione", "earthy notes": "Note Terrose",
  "smoke": "Fumo", "birch tar": "Catrame di Betulla", "cannabis": "Cannabis", "hay": "Fieno", "grass": "Erba", "ink": "Inchiostro",
  "galbanum": "Galbano", "davana": "Davana", "sesame": "Sesamo", "pepperwood": "Pepperwood", "mastic": "Mastice o Lentisco"
};

const chiave = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const maiuscole = (s: string) => s.replace(/(^|[\s(-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

/** Il nome italiano di un accordo di Fragella; `null` se non si conosce (resta in inglese, in ambra). */
export const accordoItaliano = (s: string) => ACCORDI[chiave(s)] ?? null;
/** Il nome italiano di una nota; se non si conosce resta il nome di Fragella. */
export function notaItaliana(s: string, noti: readonly string[] = []) {
  const it = NOTE[chiave(s)];
  if (it) return it;
  const uguale = noti.find((n) => chiave(n) === chiave(s));
  return uguale ?? maiuscole(s.trim());
}

/** «Dominant» ▸ una forza: una stima, la cartolina dà quella vera. */
const FORZE: Record<string, number> = { dominant: 100, prominent: 75, moderate: 55, subtle: 35 };
/** Durata a parole ▸ ore (stima, sulla scala di Fragrantica). */
const ORE: Record<string, number> = {
  "very weak": 2, weak: 3, poor: 3, moderate: 6, "long lasting": 8, "long-lasting": 8, "very long lasting": 10, long: 8,
  "very long": 10, eternal: 12
};
const SCIE: Record<string, string> = {
  intimate: "Intimo", soft: "Intimo", weak: "Intimo", moderate: "Moderato", strong: "Forte", heavy: "Enorme",
  enormous: "Enorme", "very strong": "Enorme"
};
const CONC: Record<string, string> = {
  "eau de toilette": "EDT", edt: "EDT", "eau de parfum": "EDP", edp: "EDP", parfum: "Parfum", perfume: "Parfum",
  "extrait de parfum": "Extrait", extrait: "Extrait", "eau de cologne": "EDC", cologne: "EDC", edc: "EDC"
};
const GENERE: Record<string, string> = { men: "uomo", male: "uomo", women: "donna", female: "donna", unisex: "unisex" };
const STAGIONI_EN: Record<string, (typeof STAG)[number]> = { winter: "inverno", spring: "primavera", summer: "estate", fall: "autunno", autumn: "autunno" };

/** La classifica delle stagioni di Fragella ▸ quattro numeri che fanno 100 (stima). */
export function stagioniDaClassifica(cl: DaFragella["stagioni"]): Modulo["stagioni"] | null {
  const v: Record<string, number> = {};
  for (const s of cl) {
    const k = STAGIONI_EN[chiave(s.nome)];
    if (k) v[k] = Math.max(0, s.voto);
  }
  const somma = STAG.reduce((a, k) => a + (v[k] ?? 0), 0);
  if (!somma) return null;
  const pct = STAG.map((k) => Math.round(((v[k] ?? 0) / somma) * 100));
  // gli arrotondamenti: la differenza va alla stagione più alta, così fanno 100
  const max = pct.indexOf(Math.max(...pct));
  pct[max] += 100 - pct.reduce((a, b) => a + b, 0);
  return { inverno: String(pct[0]), primavera: String(pct[1]), estate: String(pct[2]), autunno: String(pct[3]) };
}

export interface DaFragellaNelModulo {
  modulo: Modulo;
  /** i campi che sono stime o nomi non tradotti: in ambra, finché la cartolina non li rifà */
  stime: Record<string, string>;
}

/** Il profumo di Fragella nel modulo di «Aggiungi profumo». `vetrina`: per proporre le occasioni come per la cartolina. */
export function moduloDaFragella(f: DaFragella, vetrina: Profumo[] = [], noteNote: readonly string[] = []): DaFragellaNelModulo {
  const m = moduloVuoto();
  const stime: Record<string, string> = {};
  m.nome = f.nome.trim();
  m.marchio = f.marchio.trim();
  m.conc = CONC[chiave(f.conc)] ?? "";
  m.genere = GENERE[chiave(f.genere)] ?? "";
  const voto = Number(String(f.voto).replace(",", "."));
  if (voto > 0 && voto <= 5) m.voto = String(Math.round(voto * 10) / 10).replace(".", ",");
  const ore = ORE[chiave(f.durata)];
  if (ore) m.durata = String(ore);
  m.scia = SCIE[chiave(f.scia)] ?? "";

  const nonTradotti: string[] = [];
  const accordi = f.accordi.slice(0, 5).map((a) => {
    const it = accordoItaliano(a.nome);
    if (!it) nonTradotti.push(a.nome);
    const forza = FORZE[chiave(a.forza)];
    return { nome: it ?? maiuscole(a.nome), forza: forza ? String(forza) : "" };
  });
  while (accordi.length < 5) accordi.push({ nome: "", forza: "" });
  m.accordi = accordi;

  const st = stagioniDaClassifica(f.stagioni);
  if (st) m.stagioni = st;

  const it = (l: string[]) => [...new Set(l.map((n) => notaItaliana(n, noteNote)).filter(Boolean))];
  m.piramide = { testa: it(f.piramide.testa), cuore: it(f.piramide.cuore), fondo: it(f.piramide.fondo) };
  const tutte = [...m.piramide.testa, ...m.piramide.cuore, ...m.piramide.fondo];
  m.note = (tutte.length ? tutte : it(f.note)).slice(0, 8);

  const nomi = m.accordi.map((a) => a.nome).filter(Boolean);
  m.colore = coloreDa(nomi);
  m.occasioni = occasioniDa(nomi, m.colore, vetrina);

  if (m.accordi.some((a) => a.forza)) stime.accordi = "Le forze sono stime di Fragella: per quelle di Fragrantica aggiungi la cartolina.";
  if (nonTradotti.length) stime.accordi = (stime.accordi ? stime.accordi + " " : "") + "Non conosco: " + nonTradotti.join(", ") + ".";
  if (st) stime.stagioni = "Stima di Fragella: per i voti veri di Fragrantica aggiungi la cartolina.";
  if (m.durata || m.scia) stime.durata = "Durata e scia sono stime di Fragella.";
  if (m.voto) stime.voto = "Il voto è quello di Fragella: la cartolina dà quello di Fragrantica.";
  return { modulo: m, stime };
}
