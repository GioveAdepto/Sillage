/* Prova dei comandi della Boutique rifinita (29/12/2026) in un browser vero, col ponte finto (prove/server-finto.mjs).
   Prima: cd app && VITE_PONTE=http://127.0.0.1:8800/api npm run build
   Poi, dalla radice del repo: node prove/prova-comandi.mjs
   Collezione (filtri in una riga, ordine, ricerca dalla lente), scheda in quattro parti col menu «…», Altro e il
   ritorno dalle sue pagine, «Tutte» in Consigliami. */
import { chromium } from "playwright";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { avvia } from "./server-finto.mjs";

const QUI = dirname(fileURLToPath(import.meta.url));
const BOCCETTE = JSON.parse(readFileSync(join(QUI, "..", "data", "profumi.json"), "utf8")).filter((p) => !p.tipoPossesso || p.tipoPossesso === "full").length;
const srv = await avvia({ porta: 8800, cartella: join(QUI, "..", "app", "dist") });
const browser = await chromium.launch();
const errori = [];
const controlla = (cond, cosa) => {
  if (!cond) errori.push("manca: " + cosa);
  else console.log("ok  " + cosa);
};

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await ctx.addInitScript(() => localStorage.setItem("sillage-app:chiave", "prova"));
  const p = await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errori.push("errore: " + e.message));
  const teche = () => p.$$eval(".scaffale .voce", (x) => x.length);
  const aspettaTeche = (n) => p.waitForFunction((k) => document.querySelectorAll(".scaffale .voce").length === k, n);

  await p.goto(srv.url + "#/collezione");
  await p.waitForSelector(".scaffale .voce", { timeout: 20000 });
  await p.click(".filtri .chip:text-is('Freschi')");
  await p.waitForSelector(".filtri .chip.scelto");
  const filtrate = await teche();
  controlla((await p.textContent(".filtri .chip.scelto")) === "Freschi" && filtrate < BOCCETTE, "il filtro scelto va in testa alla riga con lo stesso nome");
  controlla((await p.textContent(".registro")).includes(`${filtrate} di ${BOCCETTE} boccette`), "il conto dice quante ne restano");
  await p.click(".chip-cassetto");
  await p.click(".cassetto .chip:has-text('Ufficio')");
  await p.click(".cassetto-piede .pieno");
  await p.waitForSelector(".cassetto", { state: "detached" });
  await p.waitForFunction(() => document.querySelectorAll(".filtri .chip.scelto").length === 2);
  controlla(true, "chiuso il cassetto, i due filtri sono nella riga");
  await p.click("[aria-label='Togli il filtro Ufficio']");
  await p.click("[aria-label='Togli il filtro Freschi']");
  await aspettaTeche(BOCCETTE);
  controlla(true, "la × li toglie");
  await p.selectOption(".ordina select", "alpha");
  await p.waitForFunction(() => location.hash.includes("o=alpha"));
  const nomi = await p.$$eval(".scaffale .nome", (n) => n.map((x) => x.textContent.toLowerCase()));
  controlla(nomi[0] === [...nomi].sort()[0], "«Ordina» fuori dal cassetto mette in ordine di nome");
  controlla(!(await p.isVisible(".cerca")), "la ricerca è nascosta finché non si tocca la lente");
  await p.click("[aria-label='Cerca nella collezione']");
  await p.keyboard.type("encre noire sport", { delay: 40 });
  await aspettaTeche(1);
  await p.click("[aria-label='Chiudi la ricerca']");
  await aspettaTeche(BOCCETTE);
  controlla(true, "la lente cerca subito e, richiusa, svuota la ricerca");

  await p.click("#teca-24");
  // ora per ora (№ 24, Encre Noire: cipresso · vetiver · legno di cashmere e muschio, 7 ore)
  const banda = p.locator(".ore-banda");
  await banda.scrollIntoViewIfNeeded();
  controlla(/cipresso/.test(await p.textContent(".ore-senti")), "ora per ora: appena messo si sente la testa");
  const r = await banda.boundingBox();
  await p.mouse.move(r.x + 5, r.y + 30);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * 0.3, r.y + 30);
  await p.mouse.up();
  controlla(/soprattutto\s*vetiver/.test(await p.textContent(".ore-senti")), "trascinando si passa al cuore");
  await banda.press("End");
  controlla(/quasi svanito.*muschio/.test(await p.textContent(".ore-senti")) && /dopo 7 ore/.test(await p.textContent(".ore-quando")), "in fondo, dopo la durata, è quasi svanito");
  await p.fill(".ore-inizio input", "22:00");
  await banda.press("End");
  controlla(/Ore 05:00/.test(await p.textContent(".ore-quando")), "l'ora di partenza si cambia, anche oltre la mezzanotte");
  await p.click("#scheda-quando");
  await p.waitForSelector(".parte h3:text-is('Stagioni')");
  controlla(!(await p.$(".parte h3:text-is('Piramide')")), "la parte «Quando» mostra solo i suoi dati");
  await p.keyboard.press("ArrowRight");
  await p.waitForSelector("#scheda-simili[aria-selected=true]");
  controlla(true, "le frecce passano da una parte all'altra");
  await p.evaluate(() => scrollTo(0, 99999));
  await p.waitForTimeout(150);
  controlla((await p.$eval(".parti", (e) => e.getBoundingClientRect().top)) > -2, "le parti restano in vista scorrendo");
  await p.evaluate(() => scrollTo(0, 0));
  await p.click("[aria-label='Altre azioni']");
  controlla(/Confronta con un altro.*Condividi.*Apri su Fragrantica/.test(await p.textContent(".foglietto")), "il menu «…» con le azioni");
  await p.keyboard.press("Escape");
  await p.waitForSelector(".foglietto", { state: "detached" });
  controlla(true, "Esc lo chiude");
  await p.click(".barra .torna");
  await p.waitForSelector("#teca-24");
  controlla((await p.$eval(".ordina select", (e) => e.value)) === "alpha", "indietro: la Collezione com'era");

  await p.click(".timone li:last-child a");
  for (const voce of ["Guida", "Layering", "Acquisti", "Confronta", "Aggiungi un profumo", "Impostazioni"]) {
    await p.click(`.indice-voce b:text-is("${voce}")`);
    await p.waitForSelector(`h1:text-is("${voce}")`);
    await p.click(".torna:has-text('Altro')");
    await p.waitForSelector("h1:text-is('Altro')");
  }
  controlla(true, "ogni pagina di Altro ha il nome della sua voce e il ritorno");
  await p.goto(srv.url + "#/collezione?scegli=1&sel=3,24");
  await p.click(".vassoio .pieno");
  await p.click(".torna:has-text('Indietro')");
  await p.waitForSelector(".scaffale");
  controlla(true, "Confronta aperto dalla Collezione torna alla Collezione");

  await p.click(".timone li:first-child a");
  await p.click("[aria-label='Tutte le occasioni']");
  await p.click(".dove-vai .chip:text-is('Matrimonio')");
  await p.waitForFunction(() => {
    const riga = document.querySelector(".dove .chips"),
      c = riga.querySelector("[aria-pressed=true]")?.getBoundingClientRect(),
      r = riga.getBoundingClientRect();
    return c && c.left >= r.left - 1 && c.right <= r.right + 1;
  });
  controlla(true, "l'occasione scelta da «Tutte» si vede nella riga");

  // come su iPhone: il giroscopio vuole un permesso, che non si chiede mai; il riflesso scorre da solo
  const ios = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ios.addInitScript(() => {
    localStorage.setItem("sillage-app:chiave", "prova");
    window.richieste = 0;
    DeviceOrientationEvent.requestPermission = () => (window.richieste++, Promise.resolve("granted"));
  });
  const q = await ios.newPage();
  q.setDefaultTimeout(20000);
  q.on("pageerror", (e) => errori.push("errore: " + e.message));
  await q.goto(srv.url + "#/profumo/24");
  await q.waitForSelector(".scena .riflesso.vivo", { state: "attached" });
  await q.waitForTimeout(3000);
  await q.tap("#scheda-quando");
  await q.waitForSelector(".parte h3:text-is('Stagioni')");
  const luce = () => q.$eval(".scena", (e) => parseFloat(e.style.getPropertyValue("--gx")));
  const prima = await luce();
  await q.waitForFunction((x) => Math.abs(parseFloat(document.querySelector(".scena").style.getPropertyValue("--gx")) - x) > 10, prima);
  controlla((await q.evaluate(() => window.richieste)) === 0, "su iPhone il riflesso scorre da solo e il giroscopio non si chiede");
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
