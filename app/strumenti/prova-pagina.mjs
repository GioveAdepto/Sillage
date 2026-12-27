/* Prova della lettura della pagina di Fragrantica (src/cartolina/pagina.ts) su una pagina SINTETICA disegnata qui a
   rettangoli, chiara e scura, con un lettore finto che «legge» le parole dove le abbiamo messe: accordi, stagioni,
   giorno, durata e scia devono tornare dalle barre, la frase deve dare nome, marchio e piramide, e la scia deve
   seguire i voti. Gira a ogni push (prova.yml). Il lettore vero si tara con strumenti/tara-pagina.mjs.

   Dalla cartella app/: node strumenti/prova-pagina.mjs */
import { carica } from "./cartolina-node.mjs";
const { leggiPagina, sorgenteDa, sciaDaVoti, oreDaVoti, capisciFrase, trovatoIn, forzaDaBarra, giornoDaVoti } = await carica();
let errori = 0, controlli = 0;
const J = JSON.stringify;
const verifica = (cosa, ok, d = "") => { controlli++; if (!ok) { errori++; console.log("  NO!  " + cosa + " — " + d); } };

const SCURO = { fondo: [24, 24, 27], scheda: [39, 39, 42], binario: [63, 63, 70] };
const CHIARO = { fondo: [255, 255, 255], scheda: [250, 250, 250], binario: [228, 228, 231] };
const VERDE = [13, 148, 136];

/** Una pagina larga 800 (400 punti × 2): le misure sono quelle vere del sito, lette il 27/12/2026. */
function pagina({ tema, accordi, quando, durata, scia, copri = [], solo = false, lunga = 5000 }) {
  const W = 800, H = lunga, data = new Uint8ClampedArray(W * H * 4), parole = [], righe = [];
  const r = (x0, y0, x1, y1, c) => { for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) data.set([...c, 255], (y * W + x) * 4); };
  const scrivi = (testo, x, y, h = 24) => { for (const p of testo.split(" ")) { const w = p.length * h * 0.5; if (!copri.includes(p + "@" + y)) parole.push({ testo: p, conf: 95, x0: x, y0: y, x1: x + w, y1: y + h }); x += w + h * 0.3; } };
  r(0, 0, W, H, tema.fondo);
  if (!solo) {
    scrivi("Accordi Principali", 490, 540);
    const colori = [[119, 68, 20], [204, 51, 0], [188, 77, 16], [238, 54, 59], [14, 140, 29], [173, 119, 39]];
    accordi.forEach(([nome, pct], i) => { r(418, 584 + i * 40, 418 + 368 * pct / 100, 624 + i * 40, colori[i]); if (i < 5) righe.push(nome); });
    ["inverno", "primavera", "estate", "autunno", "giorno", "notte"].forEach((n, i) => {
      const x = 32 + i * 126, y = 1500;
      scrivi(n, x + 55 - n.length * 6, y);
      r(x, y + 36, x + 110, y + 48, tema.binario);
      r(x, y + 36, x + 110 * quando[i] / 100, y + 48, [[120, 214, 240], [159, 229, 132], [252, 149, 138], [249, 190, 110], [245, 158, 11], [139, 184, 212]][i]);
    });
    scrivi("Valutazione del profumo 4.34 su 5 con 1,662 voti", 30, 1610);
    scrivi("Lalique", 600, 420);
    ["Ombre Noire di Lalique è una fragranza del gruppo", "Orientale Speziato da uomo. Ombre Noire è stato", "lanciato nel 2017. Le note di testa sono Menta e", "Bergamotto; le note di cuore sono Cannella; le note di", "base sono Mirra, Olibano e Legno di Cedro."].forEach((t, i) => scrivi(t, 48, 1800 + i * 48));
  }
  const barre = (voci, v, y) => {
    r(16, y - 170, 784, y + voci.length * 64, tema.scheda);
    voci.forEach((n, i) => {
      scrivi(n, 48, y + i * 64);
      r(304, y + i * 64 + 4, 756, y + i * 64 + 24, tema.binario);
      r(304, y + i * 64 + 4, 304 + 452 * v[i][0] / 100, y + i * 64 + 24, VERDE);
    });
  };
  const base = solo ? 300 : 3000;
  if (durata) barre(["scarsa", "debole", "moderata", "buona", "ottima"], durata, base);
  if (scia) barre(["leggera", "moderata", "intensa", "enorme"], scia, base + 620);
  // il tasto tondo «torna su» sopra la fine dell'ultima barra
  if (scia) r(670, base + 620 + 3 * 64 - 20, 770, base + 620 + 3 * 64 + 60, tema.scheda);
  for (const v of [durata, scia]) if (v) righe.push(...v.map((x) => x[1]));
  const s = sorgenteDa({ width: W, height: H, data });
  let da = 0;
  const sorgente = { ...s, striscia: (a, b) => ((da = a), s.striscia(a, b)) };
  const riconosci = async (img, modo) => modo === "riga" ? { testo: righe.shift() ?? "", parole: [] }
    : { testo: "", parole: parole.filter((p) => p.y0 >= da && p.y1 <= da + img.height).map((p) => ({ ...p, y0: p.y0 - da, y1: p.y1 - da })) };
  return leggiPagina(sorgente, riconosci, { marchi: ["Lalique"], note: ["Menta"] });
}
const OMBRE = {
  accordi: [["legnoso", 100], ["speziato caldo", 85.4], ["ambra", 84.9], ["dolce", 72.4], ["speziato fre...", 70.7], ["tabacco", 65]],
  quando: [100, 38.2, 9.2, 99.9, 50, 90.8],
  durata: [[3, "37"], [10, "101"], [58, "612"], [26, "272"], [4, "41"]],
  scia: [[13, "151"], [63, "721"], [17, "190"], [7, "84"]]
};
for (const [nome, tema] of [["scura", SCURO], ["chiara", CHIARO]]) {
  const p = await pagina({ tema, ...OMBRE, copri: ["enorme@" + (3000 + 620 + 3 * 64)] });
  verifica(nome + ": trova tutto", trovatoIn(p).length === 7, J(trovatoIn(p)));
  verifica(nome + ": nome, marchio, genere", p.nome === "Ombre Noire" && p.marchio === "Lalique" && p.genere === "uomo", J([p.nome, p.marchio, p.genere]));
  verifica(nome + ": voto e voti", p.voto === 4.34 && p.voti === 1662, J([p.voto, p.voti]));
  verifica(nome + ": accordi", p.accordi.map((a) => a.nome + a.forza).join() === "Legnoso100,Speziato Caldo87,Ambra87,Dolce76,Speziato Fresco75", J(p.accordi));
  verifica(nome + ": stagioni e giorno", p.stagioni && [40.4, 15.4, 3.7, 40.4].every((a, i) => Math.abs(Object.values(p.stagioni)[i] - a) <= 1) && p.giorno === 43, J([p.stagioni, p.giorno]));
  verifica(nome + ": piramide", J(p.piramide) === J({ testa: ["Menta", "Bergamotto"], cuore: ["Cannella"], fondo: ["Mirra", "Olibano", "Legno di Cedro"] }), J(p.piramide));
  verifica(nome + ": barre di durata", p.durata?.barre.every((b, i) => Math.abs(b - OMBRE.durata[i][0]) <= 1), J(p.durata));
  verifica(nome + ": barre di scia, anche con una voce non letta e il tasto sopra", p.scia?.barre.every((b, i) => Math.abs(b - OMBRE.scia[i][0]) <= 1), J(p.scia));
  verifica(nome + ": numeri letti", p.scia?.numeri?.join() === "151,721,190,84", J(p.scia));
  verifica(nome + ": scia Moderato, 6 ore", sciaDaVoti(p.scia).scia === "Moderato" && oreDaVoti(p.durata) === 6);
}
const pezzo = await pagina({ tema: SCURO, solo: true, lunga: 1400, durata: OMBRE.durata, scia: OMBRE.scia });
verifica("solo le barre: durata e scia e nient'altro", trovatoIn(pezzo).join() === "durata,scia", J(trovatoIn(pezzo)));
const storto = await pagina({ tema: SCURO, solo: true, lunga: 1400, scia: [[13, "151"], [63, "127"], [17, "190"], [7, "84"]] });
verifica("un numero letto male non passa: restano le barre", storto.scia?.numeri === null && sciaDaVoti(storto.scia).scia === "Moderato", J(storto.scia));
const niente = await pagina({ tema: CHIARO, solo: true, lunga: 1400 });
verifica("un'immagine qualunque: non trova niente", trovatoIn(niente).length === 0 && niente.durata === null, J(niente));

// ── la regola dei voti (gli stessi casi del ricontrollo del 27/12) ──
const v = (...numeri) => ({ barre: numeri.map(() => 0), numeri });
verifica("Atlas: Forte", sciaDaVoti(v("86", "375", "1.3k", "1k")).scia === "Forte");
const eros = sciaDaVoti(v("327", "3.1k", "2.9k", "297"));
verifica("Eros EDP: in bilico, sceglie chi aggiunge", eros.scia === "" && eros.bilico.join() === "Moderato,Forte", J(eros));
verifica("Agar Wood: Moderato", sciaDaVoti(v("27", "178", "61", "13")).scia === "Moderato");
verifica("nessun voto: niente scia", sciaDaVoti({ barre: [0, 0, 0, 0], numeri: null }).scia === "" && oreDaVoti({ barre: [0, 0, 0, 0, 0], numeri: null }) === null);
verifica("ore dai voti", [oreDaVoti(v("33", "42", "229", "884", "1.7k")), oreDaVoti(v("52", "207", "1.5k", "829", "51")), oreDaVoti(v("154", "437", "4.4k", "8.1k", "1.2k"))].join() === "9,6,7");
verifica("le scale della cartolina", forzaDaBarra(30) === 40 && forzaDaBarra(100) === 100 && giornoDaVoti(1, 0) === 84 && giornoDaVoti(0, 1) === 20 && giornoDaVoti(0, 0) === null);

// ── la frase ──
const g = capisciFrase("Acqua di Giò Eau de Parfum di Giorgio Armani è una fragranza del gruppo Aromatico Acquatico da uomo. Le note di testa sono Note Marine e Mandarino Verde; le note di cuore sono Salvia Sclarea, Lavanda e Geranio; le note di base sono Note Minerali, Vetiver e Patchouli.");
verifica("«di» nel nome", g.nome === "Acqua di Giò" && g.marchio === "Giorgio Armani" && g.conc === "EDP", J(g));
const c = capisciFrase("Colonia di Acqua di Parma e una fragranza del gruppo Agrumato per uomo e donna. Le note di testa sono Limone.", [], [], ["Acqua di Parma"]);
verifica("«di» nel marchio, scritto da solo sopra il logo", c.nome === "Colonia" && c.marchio === "Acqua di Parma" && c.genere === "unisex" && c.piramide.testa.join() === "Limone", J(c));
const semi = capisciFrase("Muse di Yves Saint Laurent è una fragranza del gruppo Legnoso unisex. Le note di cuore sono Iris e Semi di Ambretta (Malva Muschiata); le note di base sono Inchiostro.");
verifica("il secondo nome fra parentesi resta fuori", semi.piramide.cuore.join() === "Iris,Semi di Ambretta" && semi.genere === "unisex", J(semi));

console.log(`${controlli} controlli sulla pagina di Fragrantica sintetica, ${errori} falliti.`);
if (errori) process.exit(1);
