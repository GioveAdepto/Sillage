/* Un Fragella FINTO per le prove (porta 8897): risponde a GET /api/v1/fragrances?search=… come api.fragella.com
   (stessa forma dei loro esempi), conta le richieste (GET /prove/conta) e serve una foto finta sotto /cdn/. Nessuna
   richiesta al Fragella vero, nessuna chiave vera: la chiave buona è «prova-fragella».

   Si lancia dalla cartella app/:   node strumenti/fragella-finto.mjs
   poi il ponte locale con  --var FRAGELLA_CHIAVE:prova-fragella --var FRAGELLA_URL:http://127.0.0.1:8897/api/v1
   --var FRAGELLA_FOTO:http://127.0.0.1:8897/cdn/   (ponte/LEGGIMI.md). Prova: strumenti/prova-fragella.mjs. */
import { createServer } from "node:http";

export const BASE = "http://127.0.0.1:8897";
// un PNG 1×1
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
export const SAUVAGE = {
  _id: "EauSauvage", Name: "Eau Sauvage", Brand: "Christian Dior", Year: "1966", rating: "4", Gender: "men",
  Longevity: "Moderate", Sillage: "Moderate", OilType: "Eau de Toilette", product_type: "perfume", Confidence: "high",
  "Image URL": BASE + "/cdn/eau-sauvage.webp",
  "Season Ranking": [{ name: "spring", score: 2.384 }, { name: "fall", score: 2.066 }, { name: "summer", score: 2.019 }, { name: "winter", score: 1.12 }],
  "General Notes": ["Hedione", "Galbanum", "Petitgrain", "Vetiver", "Pink Pepper"],
  "Main Accords": ["aromatic", "citrus", "fresh spicy", "woody", "earthy", "mossy"],
  "Main Accords Percentage": { aromatic: "Dominant", citrus: "Dominant", "fresh spicy": "Prominent", woody: "Prominent", earthy: "Moderate", mossy: "Subtle" },
  Notes: { Top: [{ name: "Lemon" }, { name: "Bergamot" }, { name: "Basil" }], Middle: [{ name: "Jasmine" }, { name: "Coriander" }], Base: [{ name: "Oakmoss" }, { name: "Vetiver" }, { name: "Musk" }] }
};
const CANDELA = { ...SAUVAGE, _id: "candela", Name: "Eau Sauvage Candle", product_type: "scented candle" };

let conta = 0;
const server = createServer((req, res) => {
  const u = new URL(req.url, BASE);
  if (u.pathname === "/prove/conta") return res.end(JSON.stringify({ conta }));
  if (u.pathname.startsWith("/cdn/")) { res.setHeader("Content-Type", "image/png"); return res.end(PNG); }
  if (u.pathname !== "/api/v1/fragrances") { res.statusCode = 404; return res.end("{}"); }
  if (req.headers["x-api-key"] !== "prova-fragella") { res.statusCode = 401; return res.end(JSON.stringify({ error: "Invalid API key" })); }
  conta++;
  const q = (u.searchParams.get("search") || "").toLowerCase();
  if (q.includes("finite")) { res.statusCode = 429; return res.end("{}"); }
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(q.includes("sauvage") ? [SAUVAGE, CANDELA] : []));
});
if (process.argv[1] && process.argv[1].endsWith("fragella-finto.mjs")) server.listen(8897, "127.0.0.1", () => console.log("Fragella finto su " + BASE));
