// I gesti della scheda col dito, come su iPhone (tocchi veri via CDP): di lato si passa al profumo dopo, e la scheda
// nuova torna al suo posto (prima del 18/12 restava spostata di lato, mezza fuori dallo schermo); in giù si chiude.
// Ponte finto, mai il database vero. Lancio: node prove/prova-gesti.mjs (dopo la build col ponte finto).
import { chromium, devices } from "playwright";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { avvia } from "./server-finto.mjs";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "app", "dist");
const errori = [];
const controlla = (cond, cosa) => {
  if (!cond) errori.push("manca: " + cosa);
  console.log((cond ? "ok  " : "NO  ") + cosa);
};
const srv = await avvia({ porta: 8800, cartella: DIST });
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => localStorage.setItem("sillage-app:chiave", "prova"));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errori.push("errore: " + e.message));
  await p.goto(srv.url + "#/profumo/24");
  await p.waitForSelector(".nome-grande", { timeout: 30000 });
  await p.waitForTimeout(2000);
  const cdp = await ctx.newCDPSession(p);
  const tocco = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const stato = () =>
    p.evaluate(() => {
      const a = document.querySelector(".scheda");
      return { hash: location.hash, x: Math.round(a.getBoundingClientRect().x), tr: a.style.transform, larga: document.documentElement.scrollWidth };
    });
  let prima = (await stato()).hash;
  for (let giro = 1; giro <= 3; giro++) {
    await tocco("touchStart", 330, 300);
    for (let i = 1; i <= 12; i++) {
      await tocco("touchMove", 330 - i * 20, 303);
      await p.waitForTimeout(16);
    }
    await tocco("touchEnd");
    await p.waitForTimeout(1200);
    const s = await stato();
    controlla(s.hash !== prima && s.hash.startsWith("#/profumo/"), `gesto ${giro} a sinistra: il profumo dopo (${s.hash})`);
    controlla(!s.tr && Math.abs(s.x - 20) <= 1 && s.larga <= 390, `gesto ${giro}: la scheda nuova è al suo posto (x ${s.x})`);
    prima = s.hash;
  }
  // in giù dalla cima: si chiude
  await tocco("touchStart", 200, 200);
  for (let i = 1; i <= 12; i++) {
    await tocco("touchMove", 202, 200 + i * 20);
    await p.waitForTimeout(16);
  }
  await tocco("touchEnd");
  await p.waitForTimeout(1500);
  controlla((await p.evaluate(() => location.hash)).startsWith("#/collezione"), "tirata giù, la scheda si chiude sulla Collezione");
  await ctx.close();
} catch (e) {
  errori.push("interrotta: " + (e.stack || e.message));
}
await browser.close();
srv.chiudi?.();
if (errori.length) {
  console.log("\n" + errori.join("\n"));
  process.exit(1);
}
console.log("tutto a posto");
process.exit(0);
