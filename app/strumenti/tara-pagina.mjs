/* Taratura della lettura della pagina di Fragrantica (src/cartolina/pagina.ts) col lettore vero (Tesseract, in Node) su
   schermate vere, fuori da git: la pagina intera o un pezzo, chiara o scura. Stampa quello che ha capito.

   Dalla cartella app/:  node strumenti/tara-pagina.mjs <schermata.png | .jpg> [altre…]
   (la lingua del lettore si scarica la prima volta; LINGUA=<cartella con ita.traineddata> se c'è già) */
import { mkdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { leggiImmagine, carica, lettoreNode, ridimensiona } from "./cartolina-node.mjs";

const file = process.argv.slice(2);
if (!file.length) throw new Error("serve almeno una schermata");
const profumi = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data", "profumi.json"), "utf8"));
const unici = (v) => [...new Set(v.filter(Boolean))];
const noti = { accordi: unici(profumi.flatMap((p) => p.accordi || [])), note: unici(profumi.flatMap((p) => p.noteElenco || [])), marchi: unici(profumi.map((p) => p.brand)) };
const { leggiPagina, sorgenteDa, sciaDaVoti, oreDaVoti, trovatoIn, larghezzePagina } = await carica();
const cache = process.env.LINGUA || join(tmpdir(), "sillage-tesseract");
mkdirSync(cache, { recursive: true });
const lettore = await lettoreNode(cache);
for (const f of file) {
  const img = leggiImmagine(f);
  const t = Date.now();
  let p;
  for (const w of larghezzePagina(img.width)) {
    p = await leggiPagina(sorgenteDa(ridimensiona(img, w)), lettore.riconosci, noti);
    if (trovatoIn(p).length) break;
  }
  console.log(`\n${f} (${img.width}×${img.height}, ${((Date.now() - t) / 1000).toFixed(1)} s)`);
  console.log(JSON.stringify(p, null, 1).replace(/\n\s+/g, " "));
  if (p.scia) console.log("scia:", JSON.stringify(sciaDaVoti(p.scia)));
  if (p.durata) console.log("ore:", oreDaVoti(p.durata));
}
await lettore.chiudi();
