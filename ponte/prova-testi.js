/* PROVA USA E GETTA, mai su main: fa scrivere quattro descrizioni all'AI vera dall'anteprima di questo branch.
   Niente database, niente dati in ingresso, spenta da sola dopo due ore. */
import { MODELLO, PARAMETRI, domanda, testoDa } from "./artistica.js";
const FINE = 1798478816463;
const SCHEDE = {
 "37": {
  "profumo": "Black Afgano",
  "famiglia": "Oud fumoso",
  "accordi": "Ambra|Legnoso|Fumoso|Oud|Cannabis",
  "piramide": "Testa: cannabis, note verdi, davana, zafferano, timo · Cuore: resine, note boschive, tabacco, caffè, lampone, cannella, violetta · Fondo: legno di agar (oud), incenso, ambra, note animali, legno di guaiaco, muschio, legno di cedro, fava tonka, balsamo del gurjan, ambroxan, vaniglia"
 },
 "34": {
  "profumo": "XJ 1861 Naxos",
  "famiglia": "Gourmand mielato",
  "accordi": "Dolce|Mielato|Vanigliato|Tabacco|Lavanda",
  "piramide": "Testa: lavanda, bergamotto, limone · Cuore: miele, cannella, cashmeran, gelsomino sambac · Fondo: foglia di tabacco, vaniglia, fava tonka"
 },
 "24": {
  "profumo": "Encre Noire",
  "famiglia": "Vetiver terroso",
  "accordi": "Legnoso|Aromatico|Terroso|Muschiato|Speziato Fresco",
  "piramide": "Testa: cipresso · Cuore: vetiver · Fondo: legno di cashmere, muschio"
 },
 "14": {
  "profumo": "Eros",
  "famiglia": "Fougère ambrato",
  "accordi": "Vanigliato|Aromatico|Verde|Speziato Fresco|Ambra",
  "piramide": "Testa: menta, mela verde, limone · Cuore: fava tonka, ambroxan, geranio · Fondo: vaniglia del madagascar, cedro della virginia, cedro dell'atlante, vetiver, muschio di quercia"
 }
};
export async function provaTesti(env, solo) {
  if (Date.now() > FINE) return Response.json({ errore: "prova finita" }, { status: 410 });
  const impronta = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  const esiti = await Promise.all(Object.entries(SCHEDE).filter(([id]) => id === solo).map(async ([id, s]) => {
    const via = Date.now();
    try {
      let messages = domanda(s);
      // la descrizione di Black Afgano e' uno dei tre esempi di tono: per provare Black Afgano quell'esempio si toglie
      if (id === "37") messages = messages.filter((m, i) => i !== 1 && i !== 2);
      const r = await Promise.race([env.AI.run(MODELLO, { messages, ...PARAMETRI }), new Promise((_, no) => setTimeout(() => no(new Error("oltre 9 secondi")), 9000))]);
      const c = r?.choices?.[0], testo = String(c?.message?.content ?? r?.response ?? "");
      return { id, profumo: s.profumo, testo, impronta: await impronta(testo), passa: testoDa(r, s) !== null, fine: c?.finish_reason, uso: r?.usage, ms: Date.now() - via };
    } catch (e) { return { id, profumo: s.profumo, errore: e.message, ms: Date.now() - via }; }
  }));
  return Response.json({ modello: MODELLO, esiti }, { headers: { "Cache-Control": "no-store" } });
}
