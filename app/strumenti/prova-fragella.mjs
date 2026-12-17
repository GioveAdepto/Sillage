/* Prove di Fragella in «Aggiungi profumo».
   1. Senza ponte: dal profumo di Fragella al modulo (src/cartolina/fragella.ts): nomi italiani di accordi e note,
      concentrazione, genere, stagioni che fanno 100, stime segnate.
   2. Col ponte LOCALE (127.0.0.1:8787, o PONTE_LOCALE) e il Fragella FINTO (strumenti/fragella-finto.mjs, 8897) e il
      Supabase finto: cerca-fuori solo con l'accesso; tre lettere almeno; le candele tolte; la stessa ricerca la
      seconda volta dalla memoria (Fragella non la conta); 429 = «finite»; foto-fuori solo dal cdn.
      Si salta la parte 2 con SOLO_MODULO=1. Mai contro il ponte pubblicato. */
import { carica } from "./cartolina-node.mjs";
import { SAUVAGE } from "./fragella-finto.mjs";

let errori = 0;
const verifica = (cosa, ok, d = "") => { console.log((ok ? "  ok   " : "  NO!  ") + cosa + (ok ? "" : " — " + d)); if (!ok) errori++; };
const J = (o) => JSON.stringify(o).slice(0, 300);

// ── 1. il modulo ──
const { moduloDaFragella, stagioniDaClassifica, scheda } = await carica();
// la stessa riduzione del ponte (sintesiFragella), scritta a mano
const ridotto = {
  id: SAUVAGE._id, nome: SAUVAGE.Name, marchio: SAUVAGE.Brand, anno: SAUVAGE.Year, genere: SAUVAGE.Gender, conc: SAUVAGE.OilType,
  voto: SAUVAGE.rating, durata: SAUVAGE.Longevity, scia: SAUVAGE.Sillage, foto: "",
  accordi: SAUVAGE["Main Accords"].map((a) => ({ nome: a, forza: SAUVAGE["Main Accords Percentage"][a] })),
  stagioni: SAUVAGE["Season Ranking"].map((s) => ({ nome: s.name, voto: s.score })),
  piramide: { testa: SAUVAGE.Notes.Top.map((n) => n.name), cuore: SAUVAGE.Notes.Middle.map((n) => n.name), fondo: SAUVAGE.Notes.Base.map((n) => n.name) },
  note: SAUVAGE["General Notes"]
};
const { modulo: m, stime } = moduloDaFragella(ridotto, [], ["Muschio di Quercia"]);
verifica("nome e marchio", m.nome === "Eau Sauvage" && m.marchio === "Christian Dior", J(m));
verifica("EDT, da uomo", m.conc === "EDT" && m.genere === "uomo", m.conc + " " + m.genere);
verifica("accordi in italiano, al più 5", m.accordi.map((a) => a.nome).join("|") === "Aromatico|Agrumato|Speziato Fresco|Legnoso|Terroso", J(m.accordi));
verifica("forze stimate", m.accordi.map((a) => a.forza).join("|") === "100|100|75|75|55", J(m.accordi));
verifica("piramide in italiano", m.piramide.testa.join(",") === "Limone,Bergamotto,Basilico" && m.piramide.fondo.join(",") === "Muschio di Quercia,Vetiver,Muschio", J(m.piramide));
const st = m.stagioni;
verifica("stagioni che fanno 100", +st.inverno + +st.primavera + +st.estate + +st.autunno === 100 && +st.primavera > +st.inverno, J(st));
verifica("durata e scia", m.durata === "6" && m.scia === "Moderato", m.durata + " " + m.scia);
verifica("stime segnate", !!stime.accordi && !!stime.stagioni && !!stime.durata && !!stime.voto, J(stime));
verifica("nessuna classifica, nessuna stagione", stagioniDaClassifica([]) === null);
const s = scheda(m);
verifica("la scheda per il ponte", s.marchio === "Christian Dior" && s.concentrazione === "EDT" && /^Testa: limone/.test(s.piramide) && s.stagione !== "", J(s));
const sconosciuto = moduloDaFragella({ ...ridotto, accordi: [{ nome: "bubblegum", forza: "Dominant" }] }).stime;
verifica("accordo sconosciuto segnalato", /bubblegum/.test(sconosciuto.accordi || ""), J(sconosciuto));

// ── 2. il ponte ──
if (!process.env.SOLO_MODULO) {
  const { firma } = await import("./supabase-finto.mjs");
  const U = process.env.PONTE_LOCALE || "http://127.0.0.1:8787/api";
  const post = async (q, campi = {}) => (await fetch(U + "?" + q, { method: "POST", body: new URLSearchParams(campi) }));
  const pj = async (q, c) => (await post(q, c)).json();
  const conta = async () => (await (await fetch("http://127.0.0.1:8897/prove/conta")).json()).conta;
  const D = { accesso: firma("danilo@esempio.it") };
  let r = await pj("azione=collega", { chiave: "prova", ...D });
  verifica("Danilo collegato", r.ok === true || /già/.test(r.errore || ""), J(r));

  r = await pj("azione=cerca-fuori", { q: "sauvage" });
  verifica("senza accesso: no", !r.ok && !!r.errore, J(r));
  r = await pj("azione=cerca-fuori", { ...D, q: "sa" });
  verifica("due lettere: no", !r.ok && /tre/.test(r.errore || ""), J(r));
  const prima = await conta();
  const q = "sauvage " + Date.now().toString(36);
  r = await pj("azione=cerca-fuori", { ...D, q });
  verifica("trova Eau Sauvage, senza la candela", r.ok && r.risultati.length === 1 && r.risultati[0].nome === "Eau Sauvage", J(r));
  verifica("le note della piramide arrivano", r.ok && r.risultati[0].piramide.testa.join(",") === "Lemon,Bergamot,Basil", J(r.risultati?.[0]));
  r = await pj("azione=cerca-fuori", { ...D, q: q.toUpperCase() });
  verifica("la stessa ricerca dalla memoria", r.ok && r.dallaMemoria === true && (await conta()) === prima + 1, J(r));
  r = await pj("azione=cerca-fuori", { ...D, q: "finite " + Date.now() });
  verifica("ricerche finite (429)", r.finite === true, J(r));
  let f = await post("azione=foto-fuori", { ...D, url: "http://127.0.0.1:8897/cdn/eau-sauvage.webp" });
  verifica("la foto passa dal ponte", f.ok && (f.headers.get("Content-Type") || "").startsWith("image/"), f.status);
  f = await post("azione=foto-fuori", { ...D, url: "https://esempio.it/x.png" });
  verifica("foto da un altro sito: no", !f.ok, f.status);
}

console.log(errori ? `\n${errori} prove non riuscite` : "\nTutto a posto.");
process.exit(errori ? 1 : 0);
