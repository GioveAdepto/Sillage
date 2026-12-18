/* Le schermate d'avvio dell'iPhone: la lastra di vetro smerigliato dell'apertura (src/componenti/Apertura.tsx,
   stile in src/stile/rifiniture.css), chiara e scura. Sono fotografate dal browser con lo stile vero dell'app
   costruita, così l'immagine d'avvio e la lastra che si schiarisce coincidono al pixel.

   Si lancia dalla cartella app/, dopo npm run build:
       node strumenti/schermate-avvio.mjs
   Scrive public/img/avvio/avvio-LxA.png e avvio-LxA-scuro.png (poi ricostruire). I collegamenti sono in index.html. */
import { chromium } from "playwright";
import { readdirSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(APP, "dist");
const USCITA = join(APP, "public", "img", "avvio");
// (larghezza, altezza in pixel, densità): le schermate collegate in index.html
const SCHERMI = [[1290, 2796, 3], [1179, 2556, 3], [1206, 2622, 3], [1320, 2868, 3], [1170, 2532, 3],
  [1284, 2778, 3], [1125, 2436, 3], [828, 1792, 2], [1242, 2688, 3], [750, 1334, 2]];

const css = readdirSync(join(DIST, "assets")).filter((f) => f.endsWith(".css"));
if (!css.length) throw new Error("manca la build: lancia prima npm run build");
const pagina = join(DIST, "_avvio.html");
writeFileSync(pagina, `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8">
${css.map((f) => `<link rel="stylesheet" href="assets/${f}">`).join("\n")}
</head><body><div class="brina apertura"><div class="brina-lastra"><i class="brina-velo"></i><i class="brina-lampo"></i>
<div class="brina-marchio"><span class="apertura-s">S</span><span class="apertura-nome">Sillage</span><span class="apertura-sotto">Collezione privata</span></div>
</div><div class="brina-orlo"></div></div></body></html>`);
mkdirSync(USCITA, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [L, A, d] of SCHERMI)
    for (const [suffisso, tema] of [["", "light"], ["-scuro", "dark"]]) {
      const p = await browser.newPage({ viewport: { width: L / d, height: A / d }, deviceScaleFactor: d, colorScheme: tema, reducedMotion: "no-preference" });
      await p.goto(pathToFileURL(pagina).href);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(150);
      const nome = join(USCITA, `avvio-${L}x${A}${suffisso}.png`);
      await p.screenshot({ path: nome });
      console.log(`avvio-${L}x${A}${suffisso}.png`);
      await p.close();
    }
} finally {
  await browser.close();
  rmSync(pagina);
}
