/* Le famiglie delle note e degli accordi: a ogni nota della piramide un'icona e un colore, a ogni accordo il colore
   della sua barra (scelta dell'utente del 2026-11-27). Niente React: solo dati e regole.
   Le note della collezione (data/profumi.json) sono assegnate a mano; una nota nuova, aggiunta da «Aggiungi profumo»
   o da «Correggi», si riconosce da una parola che contiene («legno di…», «muschio…»), altrimenti resta senza famiglia
   (losanga d'ottone). I colori stanno in token.css (--fam-<famiglia>), le icone in componenti/Famiglie.tsx. */

export type Famiglia =
  | "agrumi"
  | "fiori"
  | "legni"
  | "spezie"
  | "erbe"
  | "mare"
  | "frutti"
  | "ambra"
  | "golosi"
  | "muschi"
  | "fumo"
  | "minerali";

/** Le famiglie nell'ordine in cui si presentano, col nome da mostrare. */
export const FAMIGLIE: { id: Famiglia; nome: string }[] = [
  { id: "agrumi", nome: "Agrumi" },
  { id: "fiori", nome: "Fiori" },
  { id: "legni", nome: "Legni" },
  { id: "spezie", nome: "Spezie" },
  { id: "erbe", nome: "Erbe e foglie" },
  { id: "mare", nome: "Mare e ozono" },
  { id: "frutti", nome: "Frutti" },
  { id: "ambra", nome: "Ambra e resine" },
  { id: "golosi", nome: "Golosi e liquori" },
  { id: "muschi", nome: "Muschi" },
  { id: "fumo", nome: "Tabacco, cuoio e incenso" },
  { id: "minerali", nome: "Minerali" }
];

const elenco = (f: Famiglia, note: string) => note.split("|").map((n) => [n.trim(), f] as const);

/** Le note della collezione, scritte come nella piramide (minuscole). */
const NOTE = new Map<string, Famiglia>([
  ...elenco(
    "agrumi",
    "agrumi|arancia amara|arancia di sicilia|bergamotto|bergamotto di calabria|chinotto|essenza di limone|lime|limone|limone di sicilia|mandarino|mandarino di sicilia|mandarino italiano|mandarino verde|pompelmo|cedro"
  ),
  ...elenco(
    "fiori",
    "eliotropio|fiore d'arancio|gelsomino|gelsomino sambac|geranio|geranio bourbon|iris|iris nero|concreta di iris|mimosa|neroli|pelargonio egiziano|rosa|violetta"
  ),
  ...elenco(
    "legni",
    "cashmeran|cedro del texas|cedro dell'atlante|cedro della virginia|legno di cedro|cipresso|legni ambrati|legno di agar (oud)|legno di cashmere|legno di guaiaco|legno di quercia|legno marino|legno secco|note boschive|note legnose|patchouli|foglia di patchouli|pepperwood|sandalo|vetiver|vetiver bourbon|vetiver di haiti|papiro"
  ),
  ...elenco(
    "spezie",
    "accordo zafferano|zafferano|cannella|cardamomo|chiodi di garofano|coriandolo|noce moscata|pepe|pepe del madagascar|pepe nero|pepe rosa|pepe timur|pimento|spezie|zenzero"
  ),
  ...elenco(
    "erbe",
    "artemisia|basilico|bacche di ginepro|cannabis|davana|erba mate|foglia di fico|foglia di tè|foglia di violetta|lavanda|lavanda del marocco|menta|mirto|note verdi|rosmarino|salvia sclarea|timo"
  ),
  ...elenco("mare", "acqua di mare|aquozone|calone|note acquatiche|note marine"),
  ...elenco("frutti", "ananas|frutti|frutto della passione|lampone|mela|mela verde|melone|note fruttate|prugna|ribes nero"),
  ...elenco("ambra", "ambra|ambra grigia|benzoino|elemi|labdano|mastice o lentisco|mirra|resine|miele"),
  ...elenco(
    "golosi",
    "accordo gourmand|aceto balsamico|assoluta di vaniglia bourbon|caffè|caffè tostato|grani di caffè tostati|castagna|cocco|cognac|crema gianduia|fava tonka|mela caramellata|orchidea vaniglia|pralina|rum|sesamo|vaniglia|vaniglia del madagascar|whisky"
  ),
  ...elenco("muschi", "ambroxan|assoluta di semi d'ambretta|muschio|muschio bianco|muschio di quercia|note animali"),
  ...elenco("fumo", "accordo inchiostro|betulla|cuoio|cuoio bianco|incenso|olibano|pelle scamosciata|tabacco|foglia di tabacco"),
  ...elenco("minerali", "note minerali|sale")
]);

/** Per le note che non sono nell'elenco: la prima parola che si riconosce decide. L'ordine conta («foglia di
    tabacco» è tabacco prima che foglia, «legno di…» è legno prima di tutto il resto). */
const INDIZI: [RegExp, Famiglia][] = [
  [/legn|cedro d|sandal|vetiver|\boud\b|agar|patchouli|guaiaco|cipress|pino|abete|ebano|teak|cashmere/, "legni"],
  [/tabacc|cuoio|pelle|incens|olibano|fum|betulla|inchiostr|catrame/, "fumo"],
  [/muschi|musk|ambrox|ambrett|animal|castoreo|zibetto/, "muschi"],
  [/vanigli|caramell|cioccolat|cacao|caff|tonka|cumarin|kulfi|pralin|gianduia|nocciol|mandorl|castagn|cocco|latte|zucchero|rum\b|whisk|cognac|liquor|biscott|torron/, "golosi"],
  [/ambra|resin|benzoin|labdan|mirra|elemi|miele|opopon|tolu|styrax|storace|mastic|lentisc|balsam/, "ambra"],
  [/marin|acquat|mare\b|ozon|calone|alghe|pioggia/, "mare"],
  [/minerale|pietra|sale\b|terra|selce|metall/, "minerali"],
  [/limon|aranci|mandarin|bergamott|pompelm|\blime\b|agrum|yuzu|cedrat|chinott/, "agrumi"],
  [/pepe|cannell|cardamom|zenzer|zafferan|spezi|chiodi|noce moscata|anice|cumino|coriandol|pimento/, "spezie"],
  [/ros[ae]\b|gelsomin|iris|fior|violett|tuberos|peoni|magnoli|ylang|gigli|mughett|orchid|gardenia|neroli|geranio|lill|osmanto|eliotropio|mimosa/, "fiori"],
  [/lavand|salvia|menta|basilic|rosmarin|timo|\btè\b|tea|erba|foglia|verd|ginepro|artemisi|mirto|fico|assenzio|cannabis/, "erbe"],
  [/mela|pera|frutt|bacch|lampon|fragol|pesca|ribes|prugn|ananas|melon|cocco|ciliegi|mango|litchi|uva|fico/, "frutti"]
];

/** La famiglia di una nota, o null se non si riconosce. */
export function famigliaNota(nota: string): Famiglia | null {
  const n = nota.trim().toLowerCase();
  if (!n) return null;
  const nota1 = NOTE.get(n);
  if (nota1) return nota1;
  for (const [re, f] of INDIZI) if (re.test(n)) return f;
  return null;
}

/** I colori degli accordi: quelli delle famiglie, più due loro (lavanda e terroso). */
export type ColoreAccordo = Famiglia | "lavanda" | "terroso";

const ACCORDI: Record<string, ColoreAccordo> = {
  acquatico: "mare",
  agrumato: "agrumi",
  ambra: "ambra",
  animalico: "fumo",
  aromatico: "erbe",
  balsamico: "ambra",
  caffè: "golosi",
  cannabis: "erbe",
  cannella: "spezie",
  cioccolato: "golosi",
  cocco: "golosi",
  cuoiato: "fumo",
  dolce: "golosi",
  "floreale bianco": "fiori",
  floreale: "fiori",
  fresco: "mare",
  "frutta secca": "golosi",
  fruttato: "frutti",
  fumoso: "fumo",
  iris: "lavanda",
  lavanda: "lavanda",
  legnoso: "legni",
  marino: "mare",
  mielato: "ambra",
  minerale: "minerali",
  muschiato: "muschi",
  "muschio vegetale": "erbe",
  oud: "legni",
  ozonico: "mare",
  rosa: "fiori",
  rum: "golosi",
  salato: "minerali",
  "speziato caldo": "spezie",
  "speziato fresco": "spezie",
  tabacco: "fumo",
  talcato: "muschi",
  terroso: "terroso",
  vanigliato: "golosi",
  verde: "erbe",
  violetta: "lavanda",
  whisky: "golosi"
};

/** Il colore di un accordo (nome come lo scrive Fragrantica), o null: allora la barra resta d'inchiostro. */
export function coloreAccordo(accordo: string): ColoreAccordo | null {
  const a = accordo.trim().toLowerCase();
  return Object.hasOwn(ACCORDI, a) ? ACCORDI[a] : famigliaNota(a);
}
