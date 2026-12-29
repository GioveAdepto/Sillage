/* Prova dell'app (React) in un browser vero, con il ponte finto di prove/server-finto.mjs.
   Prima: cd app && VITE_PONTE=http://127.0.0.1:8800/api npm run build
   Poi, dalla radice del repo: node prove/prova-nuova.mjs
   Prima l'ingresso: senza account si vede solo la pagina d'accesso (con CheMetto e «Registrati»), il ponte non
   viene chiamato e nessuna vetrina compare; con una chiave che il ponte non riconosce, di nuovo l'ingresso.
   Poi, con la chiave di prova, percorre Collezione (tutti i profumi di data/*.json), Scheda, Consigliami, il Diario con una voce messa senza rete (resta in coda,
   parte una volta sola al ritorno), la riapertura senza rete e l'avvio a freddo col ponte giù (data/*.json). */
import { chromium } from "playwright";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { avvia } from "./server-finto.mjs";
import { readFileSync } from "node:fs";

// quanti profumi e quante boccette ha la copia notturna (data/profumi.json): cambia quando se ne aggiunge uno
const PROFUMI = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "data", "profumi.json"), "utf8"));
const TUTTI = PROFUMI.length,
  BOCCETTE = PROFUMI.filter((p) => !p.tipoPossesso || p.tipoPossesso === "full").length;

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "app", "dist");
const srv = await avvia({ porta: 8800, cartella: DIST });
const browser = await chromium.launch();
const errori = [];
const controlla = (cond, cosa) => {
  if (!cond) errori.push("manca: " + cosa);
  else console.log("ok  " + cosa);
};
const seguiErrori = (page) => {
  page.on("pageerror", (e) => errori.push("errore: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|net::ERR|Transition was skipped/.test(m.text())) errori.push("console: " + m.text());
  });
};
const aspetta = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  seguiErrori(page);
  // l'ingresso: chi non è entrato non vede nessuna vetrina, e l'app non chiede niente al ponte
  const alPonte = [];
  page.on("request", (r) => {
    if (/\/api(\?|$)/.test(r.url())) alPonte.push(r.method());
  });
  await page.goto(srv.url + "#/profumo/24");
  await page.waitForSelector(".ingresso-carta", { timeout: 30000 });
  await aspetta(1500);
  const ingresso = await page.textContent(".ingresso-carta");
  controlla(/account di CheMetto/.test(ingresso), "senza account: l'ingresso dice di entrare con l'account di CheMetto");
  controlla(/Registrati/.test(ingresso), "e offre «Registrati»");
  controlla(!(await page.$(".scaffale, .nome-grande, .timone")), "nessuna vetrina, scheda o barra dietro l'ingresso");
  controlla(alPonte.length === 0, `senza account l'app non chiede niente al ponte (${alPonte.join(",")})`);
  await page.click(".ingresso-cambio button");
  controlla(!!(await page.$('input[autocomplete="nickname"]')), "«Registrati» chiede il nome in Sillage");

  // la scheda pubblica (il link da CheMetto, #/p/…): senza account il profumo si vede, solo coi dati comuni
  const chiesto = [];
  page.on("request", (r) => {
    if (r.url().includes("/api") && r.method() === "POST") chiesto.push(r.postData() || "");
  });
  await page.goto(srv.url + "#/p/15");
  await page.waitForSelector(".scheda-pubblica .nome-grande", { timeout: 15000 });
  controlla((await page.textContent(".nome-grande")) === "Eros", "senza account il link da CheMetto apre la scheda pubblica di Eros");
  controlla(!/fondo ambroxan-vanigliato/.test(await page.textContent("main")), "senza le note personali di chi lo ha");
  controlla(!!(await page.$(".scheda-dati > .artistica")), "con la descrizione artistica");
  controlla(!(await page.$(".timone, .scaffale, .livello, .indossa")), "senza barra, vetrina, residuo né «Lo metto oggi»");
  controlla(chiesto.length > 0 && chiesto.every((c) => !/chiave|accesso/.test(c)), "la scheda si chiede al ponte senza credenziali");
  await page.click(".pubblica-invito .btn-filo");
  await page.waitForSelector(".ingresso-carta", { timeout: 10000 });
  controlla(/Torna alla scheda/.test(await page.textContent(".ingresso-carta")), "«Entra» porta all'ingresso, con il ritorno alla scheda");
  await page.goto(srv.url + "#/p/9999");
  await page.waitForSelector(".scheda-pubblica .titolo-pagina", { timeout: 15000 });
  await page.waitForFunction(() => /Scheda non aperta/.test(document.querySelector(".titolo-pagina")?.textContent || ""), null, { timeout: 15000 });
  controlla(/non c'è un profumo/.test(await page.textContent("main")), "un numero che non c'è lo dice");
  await page.goto(srv.url + "#/profumo/24");
  // una chiave che il ponte non riconosce: il ponte risponde con la vetrina di Danilo, l'app non la mostra
  await page.evaluate(() => localStorage.setItem("sillage-app:chiave", "sbagliata"));
  await page.reload();
  await page.waitForSelector(".ingresso-carta .stato-chiave", { timeout: 15000 });
  controlla(!(await page.$(".scaffale")), "con una chiave che il ponte non riconosce: ancora l'ingresso, non la vetrina di Danilo");
  controlla((await page.evaluate(() => localStorage.getItem("sillage-app:dati"))) === null, "e nessuna copia della vetrina sul telefono");

  // con la chiave di prova (Danilo): la sua vetrina
  await page.evaluate(() => localStorage.setItem("sillage-app:chiave", "prova"));
  await page.goto(srv.url);
  await page.reload();
  // si apre su Consigliami (la vetrina d'apertura), prima voce della barra; la Collezione sta a #/collezione
  await page.waitForSelector(".scelta .nome-grande", { timeout: 30000 });
  controlla(
    (await page.evaluate(() => location.hash)) === "#/consigliami" &&
      (await page.textContent(".timone li:first-child .remo[aria-current=page]"))?.includes("Consigliami"),
    "l'app si apre su Consigliami, prima voce della barra"
  );
  await page.goto(srv.url + "#/?f=recenti");
  await page.waitForFunction(() => location.hash === "#/collezione?f=recenti", null, { timeout: 5000 });
  controlla(true, "un vecchio link alla collezione (#/?f=recenti) porta a #/collezione con gli stessi filtri");
  await page.goto(srv.url + "#/collezione");
  await page.waitForSelector(".scaffale .voce", { timeout: 30000 });
  controlla((await page.textContent(".conta")).includes(String(TUTTI)), `la collezione con ${TUTTI} profumi`);
  controlla((await page.$$(".scaffale .voce")).length === BOCCETTE, `${BOCCETTE} boccette sulle mensole`);
  await page.evaluate(() => navigator.serviceWorker.ready);

  await page.click("#teca-24");
  await page.waitForSelector(".nome-grande", { timeout: 10000 });
  controlla((await page.textContent(".nome-grande")) === "Encre Noire", "la scheda di Encre Noire");
  controlla(/bosco senza luna/.test((await page.textContent(".scheda-dati > .artistica")) ?? ""), "con la descrizione artistica in cima ai dati");
  // il link da CheMetto per chi ha il profumo: la sua scheda, completa
  await page.goto(srv.url + "#/p/15");
  await page.waitForURL((u) => u.hash === "#/profumo/15", { timeout: 15000 });
  await page.waitForSelector(".nome-grande", { timeout: 10000 });
  controlla((await page.textContent(".nome-grande")) === "Eros" && !!(await page.$(".indossa")), "entrato, il link da CheMetto apre la propria scheda di Eros");

  await page.goto(srv.url + "#/consigliami?occ=ufficio");
  await page.waitForSelector(".scelta .nome-grande", { timeout: 10000 });
  controlla(true, "Consigliami propone un profumo");

  // il diario: una voce messa senza rete
  await page.goto(srv.url + "#/profumo/24");
  await page.reload();
  await page.waitForSelector(".indossa", { timeout: 10000 });
  await ctx.setOffline(true);
  await page.click(".indossa");
  await aspetta(800);
  const coda = await page.evaluate(() => JSON.parse(localStorage.getItem("sillage-app:diario-coda") || "[]"));
  controlla(coda.length === 1 && coda[0].op === "metti" && coda[0].id === 24, "senza rete la voce aspetta in coda");
  controlla((await page.getAttribute(".indossa", "aria-pressed")) === "true", "e si vede subito: «Indossato oggi»");
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await aspetta(2500);
  const inviate = srv.stato.invii.filter((x) => x.op === "metti" && x.id === 24);
  controlla(inviate.length === 1, `tornata la rete parte una volta sola (${inviate.length})`);
  controlla((await page.evaluate(() => JSON.parse(localStorage.getItem("sillage-app:diario-coda") || "[]"))).length === 0, "la coda si svuota");

  await page.goto(srv.url + "#/diario");
  await page.waitForSelector(".diario-giorno", { timeout: 10000 });
  controlla((await page.textContent(".diario-giorno")).includes("Encre Noire"), "il Diario mostra la voce di oggi");

  // riapertura senza rete: tutto dalla cache del service worker e dalla copia sul telefono
  await ctx.setOffline(true);
  await page.goto(srv.url + "#/collezione");
  await page.reload();
  await page.waitForSelector(".scaffale .voce", { timeout: 15000 });
  controlla((await page.$$(".scaffale .voce")).length === BOCCETTE, "riaperta senza rete, la collezione c'è");
  await ctx.close();

  // avvio a freddo col ponte giù: niente copia sul telefono, ripiego su data/*.json (solo per Danilo: c'è la chiave)
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await ctx2.addInitScript(() => localStorage.setItem("sillage-app:chiave", "prova"));
  const p2 = await ctx2.newPage();
  seguiErrori(p2);
  await p2.route("**/api*", (r) => r.abort());
  await p2.goto(srv.url + "#/collezione");
  await p2.waitForSelector(".scaffale .voce", { timeout: 20000 });
  controlla((await p2.textContent(".conta")).includes(String(TUTTI)), `avvio a freddo col ponte giù: ${TUTTI} profumi da data/*.json`);
  await ctx2.close();

  // un campione finito (Black Afgano, 37): «L'ho finito» lo spegne in Collezione e lo toglie da Consigliami;
  // «Ora ce l'ho in boccetta» con 50 ml lo porta tra le boccette
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await ctx3.addInitScript(() => localStorage.setItem("sillage-app:chiave", "prova"));
  const p3 = await ctx3.newPage();
  seguiErrori(p3);
  await p3.goto(srv.url + "#/profumo/37");
  await p3.click("#scheda-mio", { timeout: 20000 });
  await p3.waitForSelector(".scheda-finito", { timeout: 20000 });
  await p3.click("text=L'ho finito");
  await p3.waitForSelector(".finito-nota", { timeout: 10000 });
  controlla(srv.stato.residui.some((r) => r.id === 37 && r.valore === 0), "«L'ho finito» manda il residuo 0 al ponte");
  await p3.click("text=Ora ce l'ho in boccetta");
  await p3.click(".passa-capienze >> text=50 ml");
  await p3.click("text=Passa a boccetta");
  await p3.waitForFunction(() => [...document.querySelectorAll(".sez h3")].some((h) => /La boccetta/.test(h.textContent || "")), null, { timeout: 10000 });
  controlla((srv.stato.boccette || []).some((b) => b.id === 37 && b.ml === 50), "«Passa a boccetta» manda 50 ml al ponte");
  controlla(!(await p3.$(".finito-nota")), "passata a boccetta è piena, non più finita");
  await ctx3.close();
} catch (e) {
  errori.push("interrotta: " + (e.stack || e.message));
} finally {
  await browser.close();
  await srv.chiudi();
}
if (errori.length) {
  console.error(errori.join("\n"));
  process.exit(1);
}
console.log("tutto a posto");
