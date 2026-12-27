/* Il lettore di testo nel telefono: Tesseract (tesseract.js), gratis, senza chiavi, come lo scontorno di CheMetto.
   Si scarica solo la prima volta che si legge una cartolina (il programma da cdn.jsdelivr.net, circa 3 MB, e
   l'italiano, circa 3 MB); poi resta nel telefono (il service worker e Tesseract stesso lo tengono) e funziona
   anche senza rete. Mai nella cache iniziale dell'app.

   Nelle prove automatiche (build con VITE_LETTORE=finto) un lettore finto risponde sempre le stesse scritte:
   niente download nelle prove. La lettura vera si tara in Node con app/strumenti/tara-scritte.mjs. */
import type { Immagine, Misura } from "./misura";
import { apriLunga } from "./immagini";
import { larghezzePagina, leggiPagina, trovatoIn, type Pagina } from "./pagina";
import { capisciPiramide, daTesseract, leggiCartolina, preparaSchermata, type Note, type Riconosci, type Scritte } from "./scritte";

export type Avanza = (cosa: string, quanto?: number) => void;
let pronto: Promise<Riconosci> | null = null;

/** Il lettore vero, preparato una volta sola. */
function lettore(avanza?: Avanza): Promise<Riconosci> {
  pronto ??= (async () => {
    avanza?.("Preparo il lettore");
    const { createWorker, PSM } = await import("tesseract.js");
    const w = await createWorker("ita", 1, {
      logger: (m: { status: string; progress: number }) => {
        if (/loading|download/i.test(m.status)) avanza?.("Scarico il lettore (solo la prima volta)", m.progress);
      }
    });
    let modo = "";
    return async (img: Immagine, m: string) => {
      if (m !== modo) {
        await w.setParameters({
          tessedit_pageseg_mode: m === "riga" ? PSM.SINGLE_LINE : m === "sparso" ? PSM.SPARSE_TEXT : PSM.SINGLE_BLOCK,
          tessedit_char_whitelist: m === "numeri" ? "0123456789.,()" : ""
        });
        modo = m;
      }
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
      const { data } = await w.recognize(c, {}, { text: true, blocks: true });
      return daTesseract(data as Parameters<typeof daTesseract>[0]);
    };
  })();
  // se non è riuscito (niente rete al primo uso), la volta dopo si riprova
  pronto.catch(() => (pronto = null));
  return pronto;
}

const FINTO = import.meta.env.VITE_LETTORE === "finto";
/** Il lettore finto delle prove: «rotto» se la prova lo chiede (localStorage sillage-prova:lettore). */
const fintoRotto = () => {
  try {
    return localStorage.getItem("sillage-prova:lettore") === "rotto";
  } catch {
    return false;
  }
};

/** Le scritte della cartolina, lette nel telefono. */
export async function scritteDellaCartolina(img: Immagine, misura: Misura, noti: Parameters<typeof leggiCartolina>[3], avanza?: Avanza): Promise<Scritte> {
  if (FINTO) {
    await new Promise((r) => setTimeout(r, 300));
    if (fintoRotto()) throw new Error("lettore finto rotto");
    return {
      nome: "Profumo di Prova",
      conc: "", // la cartolina sintetica non la dice: resta da scegliere
      marchio: "Casa di Prova",
      genere: "unisex",
      voto: 4.1,
      voti: 1234,
      durata: 7,
      scia: "Forte",
      accordi: ["Legnoso", "Aromatico", "Terroso", "Muschiato", "Speziato Fresco"].slice(0, misura.accordi.length || 5),
      note: ["Vetiver", "Cipresso", "Muschio"]
    };
  }
  const riconosci = await lettore(avanza);
  avanza?.("Leggo le scritte");
  return leggiCartolina(img, misura, riconosci as Riconosci, noti);
}

/** Le note di testa, cuore e fondo da una schermata della piramide. */
export async function noteDellaSchermata(img: Immagine, noti: readonly string[], avanza?: Avanza): Promise<Note> {
  if (FINTO) {
    await new Promise((r) => setTimeout(r, 300));
    if (fintoRotto()) throw new Error("lettore finto rotto");
    return { testa: ["Bergamotto", "Limone"], cuore: ["Lavanda"], fondo: ["Vetiver", "Muschio"] };
  }
  const riconosci = await lettore(avanza);
  avanza?.("Leggo la schermata");
  const pronta = preparaSchermata(img);
  return capisciPiramide(await riconosci(pronta, "sparso"), noti, pronta.icone);
}

const PAGINA_FINTA: Pagina = {
  nome: "Profumo di Pagina", conc: "EDP", marchio: "Casa di Prova", genere: "uomo", voto: 4.34, voti: 1662,
  accordi: [["Legnoso", 100], ["Speziato Caldo", 87], ["Ambra", 87], ["Dolce", 76], ["Verde", 75]].map(([nome, forza]) => ({ nome: String(nome), forza: Number(forza) })),
  stagioni: { inverno: 41, primavera: 15, estate: 4, autunno: 40 }, giorno: 43,
  piramide: { testa: ["Menta"], cuore: ["Cannella", "Papiro"], fondo: ["Mirra"] },
  durata: { barre: [3, 10, 58, 26, 4], numeri: ["37", "101", "612", "272", "41"] },
  scia: { barre: [13, 63, 17, 7], numeri: ["151", "721", "190", "84"] },
  boccetta: null
};
/** Quello che c'è in una schermata della pagina di Fragrantica, intera o a pezzi. `chiudi` libera l'immagine: prima si
    può ancora ritagliare la boccetta da `sorgente`. */
export async function paginaDellaSchermata(file: Blob, noti: Parameters<typeof leggiPagina>[2], avanza?: Avanza) {
  const img = await apriLunga(file);
  try {
    if (FINTO) {
      await new Promise((r) => setTimeout(r, 300));
      if (fintoRotto()) throw new Error("lettore finto rotto");
      const come = localStorage.getItem("sillage-prova:pagina");
      const p = structuredClone(PAGINA_FINTA);
      if (come === "bilico") p.scia = { barre: [5, 46, 43, 6], numeri: ["327", "3.1k", "2.9k", "397"] };
      if (come === "barre") return { pagina: { ...p, nome: "", conc: "", marchio: "", genere: "" as const, voto: null, voti: null, accordi: [], stagioni: null, giorno: null, piramide: { testa: [], cuore: [], fondo: [] } }, sorgente: img.a(800), chiudi: img.chiudi };
      return { pagina: p, sorgente: img.a(800), chiudi: img.chiudi };
    }
    const riconosci = await lettore(avanza);
    let sorgente = img.a(800);
    let pagina: Pagina | null = null;
    for (const w of larghezzePagina(img.width)) {
      sorgente = img.a(w);
      pagina = await leggiPagina(sorgente, riconosci as Riconosci, noti, (q) => avanza?.("Leggo la schermata", q));
      if (trovatoIn(pagina).length) break;
    }
    return { pagina: pagina!, sorgente, chiudi: img.chiudi };
  } catch (e) {
    img.chiudi();
    throw e;
  }
}
