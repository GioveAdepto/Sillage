/* Prova della descrizione artistica (ponte/artistica.js e «LA DESCRIZIONE ARTISTICA» in ponte/ponte.js).
   SOLO_MODULO=1: solo la domanda e il controllo della risposta, senza ponte. Altrimenti anche il giro intero sul ponte
   LOCALE con un'AI finta (la avvia questo file sulla 8896), su un database locale NUOVO:
     node app/strumenti/foglio-finto.mjs
     npx wrangler@4 dev --local --test-scheduled --persist-to <cartella temporanea> --var FOGLIO_URL:http://127.0.0.1:8899/exec \
       --var SILLAGE_CHIAVE:prova --var AI_FINTA:http://127.0.0.1:8896/
     node app/strumenti/prova-artistica.mjs
   Mai contro il ponte pubblicato, mai l'AI vera. */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { domanda, testoDa } from "../../ponte/artistica.js";

let errori = 0;
const verifica = (cosa, ok, d = "") => { console.log((ok ? "  ok   " : "  NO!  ") + cosa + (ok ? "" : " — " + d)); if (!ok) errori++; };
const BUONO = "Una lanterna accesa in un giardino d'inverno, con le arance lasciate a scaldare sulla stufa. Ti fa restare un minuto in più.";
const risposta = (content, finish_reason = "stop") => ({ choices: [{ message: { content }, finish_reason }] });

verifica("un testo buono passa com'è", testoDa(risposta(BUONO)) === BUONO);
verifica("anche nella forma {response}", testoDa({ response: BUONO }) === BUONO);
verifica("virgolette, asterischi e trattini lunghi si tolgono", testoDa(risposta(`"**${BUONO.replace(", con", " — con")}**"`)) === BUONO);
verifica("il ragionamento del modello si toglie", testoDa(risposta("<think>mmh</think>\n" + BUONO)) === BUONO);
verifica("tagliato a metà: no", testoDa(risposta(BUONO, "length")) === null);
verifica("troppo corto, troppo lungo, vuoto: no", [risposta("Buono."), risposta(BUONO.repeat(4)), risposta(null), {}, null].every((r) => testoDa(r) === null));
verifica("col nome del profumo: no", testoDa(risposta(BUONO), { profumo: "Lanterna" }) === null);
verifica("«questo profumo»: no", testoDa(risposta("Questo profumo " + BUONO)) === null);
verifica("scheda senza odori: niente domanda", domanda({ marchio: "X", profumo: "Y" }) === null);
const d = domanda({ marchio: "Marca", profumo: "Nome", famiglia: "Legnoso", accordi: "Pino|Resina", piramide: "Testa: pino" });
verifica("la domanda ha accordi e piramide, non nome e marca", /Pino, Resina/.test(d.at(-1).content) && !/Marca|Nome/.test(d.at(-1).content), d.at(-1).content);

const dati = (n) => JSON.parse(readFileSync(new URL("../../data/" + n + ".json", import.meta.url), "utf8"));
const correzioni = dati("correzioni").filter((c) => c.colonna === "artistica");
const testi = correzioni.map((c) => c.a);
verifica("i testi scritti a mano rispettano le stesse regole", testi.length > 0 && testi.every((t) => testoDa({ response: t }) === t),
  testi.filter((t) => testoDa({ response: t }) !== t).join(" / "));

if (!process.env.SOLO_MODULO) {
  const U = process.env.PONTE_LOCALE || "http://127.0.0.1:8787/api";
  if (!/127\.0\.0\.1|localhost/.test(U)) throw new Error("solo sul ponte locale");
  let chiamate = 0, dice = BUONO;
  const ai = createServer((q, r) => { chiamate++; q.resume(); r.end(JSON.stringify(risposta(dice))); });
  await new Promise((ok) => ai.listen(8896, "127.0.0.1", ok));
  const post = async (azione, campi) => (await fetch(U + "?azione=" + azione, { method: "POST", body: new URLSearchParams({ chiave: "prova", ...campi }) })).json();
  const leggi = async (id) => (await post("leggi", {})).profumi.find((p) => p.id === id);
  const giro = async () => { await fetch(U.replace(/\/api$/, "/__scheduled?cron=*/5+*+*+*+*")); await aspetta(1500); };
  const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const nuovo = (nome, extra = { accordi: "Agrumato|Legnoso", piramide: "Testa: arancia" }) =>
    post("aggiungi", { dati: JSON.stringify({ cliente: "prova-" + nome.replace(/\W/g, ""), scheda: { marchio: "Prova", profumo: nome, ...extra }, possesso: { tipo: "full" } }) });

  await post("leggi", {});
  await giro();
  verifica("senza la colonna l'AI non viene chiamata", chiamate === 0, String(chiamate));
  const m = { aggiunte: dati("aggiunte").filter((a) => a.colonna === "artistica"), correzioni };
  const e = await post("modifica", { dati: JSON.stringify(m) });
  const QUI = dati("profumi").map((p) => p.id);
  verifica("la colonna e i testi entrano nel database", e.colonne === 1 && e.correzioni === correzioni.filter((c) => QUI.includes(c.id)).length, (e.testo || JSON.stringify(e)).slice(0, 300));
  verifica("rilanciare non cambia niente", (await post("modifica", { dati: JSON.stringify(m) })).correzioni === 0);
  verifica("il testo arriva all'app", (await leggi(37))?.artistica === correzioni.find((c) => c.id === 37).a);
  verifica("e nella scheda pubblica", !!(await post("scheda", { id: "37" })).profumo.artistica);

  chiamate = 0;
  const a = await nuovo("Uno");
  await aspetta(1500);
  verifica("un profumo aggiunto riceve il testo dall'AI", (await leggi(a.id))?.artistica === BUONO && chiamate === 1, `${chiamate} ${JSON.stringify(a)}`);
  verifica("i testi di prima restano", (await leggi(37)).artistica === correzioni.find((c) => c.id === 37).a);
  dice = "No.";
  const b = await nuovo("Due");
  await aspetta(1500);
  verifica("un testo non adatto non si salva", !(await leggi(b.id)).artistica);
  dice = BUONO; chiamate = 0;
  await giro();
  verifica("e non si riprova subito", chiamate === 0 && !(await leggi(b.id)).artistica, String(chiamate));
  await nuovo("Tre", {});
  await aspetta(1000);
  verifica("senza accordi né note l'AI non si chiama", chiamate === 0, String(chiamate));
  ai.close();
}
console.log(errori ? `${errori} errori` : "tutto a posto");
process.exit(errori ? 1 : 0);
