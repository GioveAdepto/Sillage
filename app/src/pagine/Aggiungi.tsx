import { Link, useNavigate, useSearchParams } from "react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useDati } from "../dati";
import { immagine } from "../profumo";
import type { Profumo } from "../tipi";
import { useTitolo } from "../componenti/comuni";
import GuidaPassi, { type Passo as PassoGuida } from "../componenti/GuidaPassi";
import { IconaAvanti, IconaCerca, IconaIndietro, IconaSi, IconaX } from "../componenti/Icone";
import { catalogoComune, cercaFuori, fotoFuori, manda, nuovoCliente, type Aggiunta, type SchedaComune } from "../aggiunte";
import { moduloDaFragella, type DaFragella } from "../cartolina/fragella";
import { misuraCartolina, type Misura } from "../cartolina/misura";
import { ritagliaBoccetta } from "../cartolina/boccetta";
import { apri, comePng, fotoPerIlPonte } from "../cartolina/immagini";
import { noteDellaSchermata, paginaDellaSchermata, scritteDellaCartolina } from "../cartolina/lettore";
import { NOMI_SCIA, VOCI_DURATA, VOCI_SCIA, oreDaVoti, sciaDaVoti, trovatoIn, type Voti } from "../cartolina/pagina";
import type { Immagine } from "../cartolina/misura";
import {
  CONCENTRAZIONI, NOMI_OCC, OCCASIONI, STAG, coloreDa, dubbi, moduloVuoto, occasioniDa, riquadroCorretto, scheda, type Colore, type Modulo
} from "../cartolina/proposte";

/* Altro ▸ Aggiungi profumo. Si cerca per nome tra le schede già in Sillage (se c'è, la si prende con i suoi dati e
   si sceglie solo la propria boccetta); se no, prima **Fragella** (il catalogo mondiale, dal ponte: nome, marchio,
   concentrazione, piramide e foto; accordi, stagioni, durata e scia come stime in ambra), poi, per i numeri veri, la
   «cartolina» di Fragrantica (anche da sola, se Fragella non lo conosce): le barre le misura il telefono, le
   scritte le legge un lettore di testo nel telefono (Tesseract, gratis, scaricato al primo uso). Al posto della
   cartolina, o insieme, le schermate della pagina di Fragrantica: anche una sola, di tutta la pagina. La scia vale solo
   dai voti (la barra più lunga), mai dall'etichetta della cartolina; prima di Salva si ricontrolla. Poi la foto, la piramide facoltativa, e Salva: la scheda va
   nell'anagrafica comune, il profumo nella vetrina di chi lo aggiunge. Senza rete va in coda.
   Nessuna memoria tra un'apertura e l'altra: si riparte sempre dalla ricerca. */

type Passo = "cerca" | "presente" | "cartolina" | "dati" | "foto" | "piramide" | "salva" | "fatto";
type Lettura = "niente" | "in-corso" | "letta" | "senza-rete" | "errore";
export interface Foto {
  tipo: string;
  dati: string;
  anteprima: string;
  da: "cartolina" | "fragella" | "pagina" | "tua";
}

const PASSI: [Passo, string][] = [
  ["cartolina", "Trova"],
  ["dati", "Dati"],
  ["foto", "Foto"],
  ["piramide", "Piramide"],
  ["salva", "Salva"]
];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const comeProfumo = (s: SchedaComune) => ({ id: s.id, brand: s.brand, name: s.name, img: s.img }) as Profumo;
const NOMI_COLORE: Record<Colore, string> = { blu: "Fresco", verde: "Aromatico", rosso: "Caldo" };

/* La guida, passo per passo. Le schermate (img) sono quelle dell'iPhone di Danilo, in public/img/guida/: un passo
   senza img resta solo testo. */
const PASSI_CARTOLINA: PassoGuida[] = [
  {
    testo: (
      <>
        Nell'app <b>Fragrantica</b> apri il profumo.
      </>
    ),
    didascalia: "Apri il profumo nell'app Fragrantica."
  },
  {
    testo: (
      <>
        Tocca <b>Condividi</b>.
      </>
    ),
    didascalia: "Tocca Condividi: compare la cartolina."
  },
  {
    testo: (
      <>
        Tocca <b>Salva immagine</b>.
      </>
    ),
    didascalia: "Tocca Salva immagine: la cartolina va nel rullino."
  },
  {
    testo: (
      <>
        Torna qui e <b>sceglila dal rullino</b>.
      </>
    )
  }
];
const PASSI_PAGINA: PassoGuida[] = [
  {
    testo: (
      <>
        Apri il profumo su <b>fragrantica.it</b> e scorri fino a <b>Durata e Scia</b>: le barre si caricano solo così.
      </>
    )
  },
  {
    testo: (
      <>
        Fai la schermata, tocca l'anteprima, poi <b>Pagina intera</b> e <b>salva in Foto</b>.
      </>
    )
  },
  {
    testo: (
      <>
        Se «Pagina intera» non c'è, fai <b>più schermate</b> e sceglile insieme.
      </>
    )
  }
];
const PASSI_PIRAMIDE: PassoGuida[] = [
  {
    testo: (
      <>
        Nella scheda di Fragrantica scorri fino alla <b>piramide</b>.
      </>
    ),
    didascalia: "Così: le note di testa, cuore e fondo, intere."
  },
  {
    testo: (
      <>
        Si vedono intere le tre righe: <b>testa, cuore, fondo</b>.
      </>
    )
  },
  {
    testo: (
      <>
        Premi insieme <b>tasto laterale e volume su</b>.
      </>
    )
  }
];

export default function Aggiungi() {
  useTitolo("Aggiungi profumo · Sillage");
  const { perId, dati, riprova } = useDati();
  const vai = useNavigate();
  const [passo, setPasso] = useState<Passo>("cerca");
  const [scelta, setScelta] = useState<SchedaComune | null>(null);
  const [m, setM] = useState<Modulo>(moduloVuoto);
  const [misura, setMisura] = useState<Misura | null>(null);
  const [cartolinaUrl, setCartolinaUrl] = useState("");
  const [lettura, setLettura] = useState<Lettura>("niente");
  const [erroreLettura, setErroreLettura] = useState("");
  const [foto, setFoto] = useState<Foto | null>(null);
  const [fotoCartolina, setFotoCartolina] = useState<Foto | null>(null);
  const [possesso, setPossesso] = useState<{ tipo: "full" | "campione"; ml: string; note: string }>({ tipo: "full", ml: "", note: "" });
  const [esito, setEsito] = useState<{ id?: number; inCoda?: boolean; errore?: string; nome: string } | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [avanza, setAvanza] = useState("");
  /** da dove vengono i dati: Fragella (stime da affinare con la cartolina) o la cartolina */
  const [fonte, setFonte] = useState<"" | "fragella" | "cartolina">("");
  const [stime, setStime] = useState<Record<string, string>>({});
  const [cercato, setCercato] = useState("");
  const cartolina = useRef<{ img: Immagine; misura: Misura } | null>(null);
  const cliente = useRef(nuovoCliente());
  /** i voti di durata e scia letti dalle schermate, e chi altro dice la scia (la cartolina, Fragella): non vale */
  const [voti, setVoti] = useState<{ durata: Voti | null; scia: Voti | null }>({ durata: null, scia: null });
  const [altraScia, setAltraScia] = useState("");
  const [schermate, setSchermate] = useState<string[]>([]);
  const [erroreSchermata, setErroreSchermata] = useState("");
  /** la boccetta di una pagina scura: si scontorna solo se la si sceglie */
  const [fotoPagina, setFotoPagina] = useState<Blob | null>(null);
  const [controllato, setControllato] = useState(false);
  const nuoviVoti = () => {
    setVoti({ durata: null, scia: null });
    setAltraScia("");
    setSchermate([]);
    setErroreSchermata("");
    setFotoPagina(null);
  };

  /* Da una scheda pubblica (#/p/24 ▸ «Mettilo nella mia vetrina»): #/aggiungi?id=24 apre subito quel profumo, come
     se lo si fosse trovato cercando. */
  const [cerca] = useSearchParams();
  const daId = Number(cerca.get("id"));
  useEffect(() => {
    if (!Number.isInteger(daId) || daId <= 0) return;
    let vivo = true;
    catalogoComune()
      .then((schede) => {
        const s = schede.find((x) => x.id === daId);
        if (vivo && s && !perId.has(daId)) {
          setScelta(s);
          setPasso("presente");
        }
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daId]);

  // a ogni passo si torna in cima
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [passo]);

  const cambia = (campi: Partial<Modulo>) => {
    setControllato(false);
    setM((x) => ({ ...x, ...campi }));
  };

  /** Le parole che il catalogo conosce già: correggono una lettura quasi giusta. */
  const noti = () => {
    const ps = dati?.profumi ?? [];
    return {
      accordi: [...new Set(ps.flatMap((p) => p.accordi ?? []))],
      note: [...new Set(ps.flatMap((p) => p.noteElenco ?? []))],
      marchi: [...new Set(ps.map((p) => p.brand).filter(Boolean))]
    };
  };

  /** Le scritte lette nel telefono vanno nei campi; le barre restano quelle misurate. */
  async function leggiLeScritte(daFragella = fonte === "fragella"): Promise<Lettura> {
    const c = cartolina.current;
    if (!c) return "niente";
    setLettura("in-corso");
    setAvanza("");
    let d;
    try {
      d = await scritteDellaCartolina(c.img, c.misura, noti(), (cosa, q) => setAvanza(q !== undefined && q < 1 ? `${cosa}: ${Math.round(q * 100)}%` : cosa));
    } catch (e) {
      setErroreLettura((e as Error).message);
      const esito = navigator.onLine === false ? "senza-rete" : "errore";
      setLettura(esito);
      return esito;
    }
    // la cartolina arrotonda la scia in su («Forte» anche se i voti dicono moderata): si dice, ma non si prende
    setAltraScia(d.scia ? `La cartolina dice «${d.scia}», ma arrotonda in su.` : "");
    setM((x0) => {
      // la grafica nuova scrive le percentuali in cifre: se lette bene, sono più esatte della barra
      const x = {
        ...x0,
        stagioni: d.stagioni
          ? { inverno: String(d.stagioni.inverno), primavera: String(d.stagioni.primavera), estate: String(d.stagioni.estate), autunno: String(d.stagioni.autunno) }
          : x0.stagioni,
        giorno: typeof d.giorno === "number" ? String(d.giorno) : x0.giorno
      };
      // un nome di accordo letto riempie la riga; se non si legge resta vuoto (lo scrive chi aggiunge)
      const accordi = x.accordi.map((a, i) => ({ ...a, nome: d.accordi[i] || a.nome }));
      if (daFragella) {
        // nome, marchio, concentrazione e note restano quelli di Fragella (il lettore può storpiarli); dalla cartolina
        // arrivano i numeri di Fragrantica
        const nomi = accordi.map((a) => a.nome).filter(Boolean);
        const colore = coloreDa(nomi);
        return {
          ...x,
          genere: d.genere || x.genere,
          voto: d.voto ? String(d.voto).replace(".", ",") : x.voto,
          voti: d.voti ? String(d.voti) : x.voti,
          durata: d.durata ? String(d.durata) : x.durata,
          accordi,
          colore,
          occasioni: occasioniDa(nomi, colore, dati?.profumi ?? [])
        };
      }
      const nomi = accordi.map((a) => a.nome).filter(Boolean);
      const colore = coloreDa(nomi);
      return {
        ...x,
        nome: d.nome || x.nome,
        marchio: d.marchio || x.marchio,
        conc: x.conc || d.conc,
        genere: d.genere || x.genere,
        voto: d.voto ? String(d.voto).replace(".", ",") : x.voto,
        voti: d.voti ? String(d.voti) : x.voti,
        durata: d.durata ? String(d.durata) : x.durata,
        accordi,
        note: d.note.length ? d.note : x.note,
        colore,
        occasioni: occasioniDa(nomi, colore, dati?.profumi ?? [])
      };
    });
    setLettura("letta");
    if (daFragella) setStime({});
    return "letta";
  }

  /** Le immagini scelte, in qualunque ordine: la cartolina è quadrata, tutto il resto è una schermata della pagina. */
  async function immaginiScelte(files: File[], daCapo = false) {
    const daFragella = !daCapo && fonte === "fragella";
    if (daCapo) {
      // si riparte: niente deve restare di un profumo letto prima
      nuoviVoti();
      setM(moduloVuoto());
      setFonte("");
      setStime({});
      setMisura(null);
      setCartolinaUrl("");
      setFoto(null);
      setFotoCartolina(null);
      cartolina.current = null;
    } else setErroreSchermata("");
    const quadrate: File[] = [],
      altre: File[] = [];
    for (const f of files) {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.src = url;
      try {
        await new Promise((si, no) => ((img.onload = si), (img.onerror = no)));
        (Math.abs(img.naturalWidth - img.naturalHeight) <= 4 && img.naturalWidth >= 500 ? quadrate : altre).push(f);
      } catch {
        setErroreSchermata("Non riesco ad aprire l'immagine «" + f.name + "»: prova a rifarla, o in due pezzi.");
      }
      URL.revokeObjectURL(url);
    }
    const esito = quadrate.length ? await cartolinaScelta(quadrate[0], daFragella) : daCapo || !cartolina.current ? "letta" : lettura;
    if (altre.length) await schermateScelte(altre, daFragella, !daFragella && !fotoCartolina, esito);
  }

  /** Le schermate della pagina di Fragrantica: ognuna riempie quello che ha. I numeri della pagina valgono più di quelli
      della cartolina; il nome di Fragella resta. */
  async function schermateScelte(files: File[], daFragella: boolean, conFoto: boolean, poi: Lettura) {
    if (!daFragella) setFonte("cartolina");
    setPasso("dati");
    setLettura("in-corso");
    for (const [i, file] of files.entries()) {
      const quale = files.length > 1 ? ` ${i + 1} di ${files.length}` : "";
      setAvanza("Leggo la schermata" + quale);
      try {
        const { pagina: p, sorgente, chiudi } = await paginaDellaSchermata(file, noti(), (cosa, q) =>
          setAvanza(cosa + (cosa === "Leggo la schermata" ? quale : "") + (q !== undefined && q < 1 ? `: ${Math.round(q * 100)}%` : ""))
        );
        try {
          const trovato = trovatoIn(p);
          if (!trovato.length) {
            setErroreSchermata("In una schermata non trovo niente di Fragrantica: deve essere la pagina del profumo, in italiano.");
            continue;
          }
          setSchermate((s) => [...new Set([...s, ...trovato])]);
          if (p.durata || p.scia) setVoti((v) => ({ durata: p.durata ?? v.durata, scia: p.scia ?? v.scia }));
          setControllato(false);
          setM((x) => {
            const accordi = p.accordi.length ? Array.from({ length: 5 }, (_, k) => ({ nome: p.accordi[k]?.nome ?? "", forza: p.accordi[k] ? String(p.accordi[k].forza) : "" })) : x.accordi;
            const nomi = accordi.map((a) => a.nome).filter(Boolean);
            const colore = p.accordi.length ? coloreDa(nomi) : x.colore;
            const note = [...p.piramide.testa, ...p.piramide.cuore, ...p.piramide.fondo];
            const ore = p.durata ? oreDaVoti(p.durata) : null;
            return {
              ...x,
              nome: daFragella ? x.nome : p.nome || x.nome,
              marchio: daFragella ? x.marchio : p.marchio || x.marchio,
              conc: x.conc || p.conc,
              genere: p.genere || x.genere,
              voto: p.voto ? String(Math.round(p.voto * 10) / 10).replace(".", ",") : x.voto,
              voti: p.voti ? String(p.voti) : x.voti,
              // le ore le scrive la cartolina; se non c'è, vengono dai voti
              durata: ore && !(cartolina.current && x.durata) ? String(ore) : x.durata,
              scia: p.scia ? sciaDaVoti(p.scia).scia : x.scia,
              accordi,
              stagioni: p.stagioni
                ? { inverno: String(p.stagioni.inverno), primavera: String(p.stagioni.primavera), estate: String(p.stagioni.estate), autunno: String(p.stagioni.autunno) }
                : x.stagioni,
              giorno: p.giorno !== null ? String(p.giorno) : x.giorno,
              piramide: note.length ? p.piramide : x.piramide,
              note: x.note.length || !note.length ? x.note : note.slice(0, 8),
              colore,
              occasioni: p.accordi.length ? occasioniDa(nomi, colore, dati?.profumi ?? []) : x.occasioni
            };
          });
          setStime((s) => ({
            ...s,
            ...(p.accordi.length ? { accordi: "" } : {}),
            ...(p.stagioni ? { stagioni: "" } : {}),
            ...(p.durata ? { durata: "" } : {}),
            ...(p.voto ? { voto: "" } : {})
          }));
          if (p.boccetta && conFoto && !cartolina.current) {
            const b = p.boccetta;
            const pezzo = await sorgente.striscia(b.y, Math.min(sorgente.height, b.y + b.h));
            const zona = { width: b.w, height: pezzo.height, data: new Uint8ClampedArray(b.w * pezzo.height * 4) };
            for (let y = 0; y < pezzo.height; y++) zona.data.set(pezzo.data.subarray((y * pezzo.width + b.x) * 4, (y * pezzo.width + b.x + b.w) * 4), y * b.w * 4);
            // su sfondo chiaro si ritaglia da sola; su sfondo scuro i tappi neri sparirebbero: ci pensa lo scontorno
            const ritaglio = b.chiara ? ritagliaBoccetta(zona, { x: 0, y: 0, w: zona.width, h: zona.height }) : null;
            if (ritaglio) {
              const f = { ...(await fotoPerIlPonte(ritaglio)), da: "pagina" as const };
              setFotoCartolina(f);
              setFoto(f);
            } else setFotoPagina(await comePng(zona));
          }
        } finally {
          chiudi();
        }
      } catch (e) {
        setErroreSchermata(
          navigator.onLine === false
            ? "La prima volta il lettore si scarica: serve la rete. Riprova dopo, o scrivi tu i dati."
            : "Non sono riuscito a leggere una schermata (" + (e as Error).message + "): prova a farla in due pezzi."
        );
      }
    }
    // com'era andata la cartolina: se il lettore non l'aveva letta, resta «Riprova»
    setLettura(poi);
  }

  /** La cartolina scelta dal rullino: misura delle barre e ritaglio della boccetta subito, nel telefono. */
  async function cartolinaScelta(file: File, daFragella: boolean): Promise<Lettura> {
    const img = await apri(file);
    const mi = misuraCartolina(img);
    setMisura(mi);
    setCartolinaUrl(URL.createObjectURL(file));
    // con Fragella i nomi restano finché il lettore non legge quelli della cartolina (stesso ordine: per forza)
    const accordi = mi.accordi.map((f, i) => ({ nome: daFragella ? m.accordi[i]?.nome ?? "" : "", forza: String(f) }));
    while (accordi.length < 5) accordi.push({ nome: "", forza: "" });
    if (daFragella) setStime((s) => ({ ...s, accordi: "", stagioni: "" }));
    else setFonte("cartolina");
    cambia({
      accordi,
      stagioni: mi.stagioni
        ? { inverno: String(mi.stagioni.inverno), primavera: String(mi.stagioni.primavera), estate: String(mi.stagioni.estate), autunno: String(mi.stagioni.autunno) }
        : { inverno: "", primavera: "", estate: "", autunno: "" },
      giorno: mi.giornoPct !== null ? String(mi.giornoPct) : ""
    });
    const ritaglio = ritagliaBoccetta(img, mi.boccetta);
    if (ritaglio && !(daFragella && fotoCartolina)) {
      const f = { ...(await fotoPerIlPonte(ritaglio)), da: "cartolina" as const };
      setFotoCartolina(f);
      setFoto(f);
    }
    cartolina.current = { img, misura: mi };
    setPasso("dati");
    return leggiLeScritte(daFragella);
  }

  /** Un profumo scelto fra quelli di Fragella: il modulo compilato (stime in ambra) e la sua foto. */
  async function daFragella(f: DaFragella) {
    const ps = dati?.profumi ?? [];
    const { modulo, stime } = moduloDaFragella(f, ps, [...new Set(ps.flatMap((p) => p.noteElenco ?? []))]);
    nuoviVoti();
    if (modulo.scia) setAltraScia(`Fragella stima «${modulo.scia}», ma non sono i voti di Fragrantica.`);
    setM({ ...modulo, scia: "" });
    if (stime.durata) stime.durata = "La durata è una stima di Fragella.";
    setStime(stime);
    setFonte("fragella");
    setMisura(null);
    setCartolinaUrl("");
    setLettura("niente");
    cartolina.current = null;
    setFoto(null);
    setFotoCartolina(null);
    setPasso("dati");
    if (f.foto)
      try {
        const ff = { ...(await fotoPerIlPonte(await apri(await fotoFuori(f.foto)))), da: "fragella" as const };
        setFotoCartolina(ff);
        setFoto(ff);
      } catch {
        /* senza foto: si sceglie dopo */
      }
  }

  async function salva(nuovo: boolean) {
    setSalvo(true);
    const a: Aggiunta = {
      cliente: cliente.current,
      scheda: nuovo ? scheda(m) : { marchio: scelta!.brand, profumo: scelta!.name, concentrazione: scelta!.conc },
      possesso: { tipo: possesso.tipo, ml: Number(possesso.ml.replace(",", ".")) || null, note: possesso.note },
      foto: nuovo && foto ? { tipo: foto.tipo, dati: foto.dati } : null
    };
    const nome = nuovo ? m.nome : scelta!.name;
    const r = await manda(a, nome);
    setSalvo(false);
    if (r.ok) {
      setEsito({ id: r.id, nome });
      riprova();
    } else if ("inCoda" in r) setEsito({ inCoda: true, nome });
    else setEsito({ errore: r.errore, nome });
    setPasso("fatto");
  }

  // ── i passi ──
  if (passo === "cerca")
    return <Cerca perId={perId} prendi={(s) => (setScelta(s), setPasso("presente"))} nuovo={(q) => (setCercato(q), setPasso("cartolina"))} />;

  if (passo === "presente" && scelta)
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("cerca")}>Cerca</Indietro>
        <p className="incisa">Già in Sillage</p>
        <Scena src={immagine(comeProfumo(scelta))} alt={scelta.name} piccola />
        <div className="ag-nome">
          <p className="incisa">{scelta.brand}</p>
          <h1>{scelta.name}</h1>
          {scelta.conc ? <p className="ag-conc">{scelta.conc}</p> : null}
        </div>
        <p className="ag-avviso">
          <IconaSi />
          <span>
            La scheda c'è già, con voti, stagioni, accordi e piramide. <b>Scegli solo la tua boccetta.</b>
          </span>
        </p>
        <Possesso v={possesso} cambia={setPossesso} />
        <button className="btn-filo pieno largo" type="button" disabled={salvo} onClick={() => salva(false)}>
          {salvo ? "Salvo…" : "Metti in vetrina"}
        </button>
        <p className="nota-piccola centro">Entra subito nella tua vetrina. Nessuna lettura, nessuna attesa.</p>
      </section>
    );

  if (passo === "cartolina")
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("cerca")}>Cerca</Indietro>
        <Passi qui="cartolina" />
        <h1 className="ag-titolo">Profumo nuovo</h1>
        <TrovaFuori iniziale={cercato} scegli={(f) => void daFragella(f)} />
        <p className="ag-oppure">Non lo trovi?</p>
        <p className="testo ag-testo">Sillage legge tutto dalle immagini di Fragrantica: una schermata di tutta la pagina basta da sola.</p>
        <GuidaPassi passi={PASSI_PAGINA} titolo="Come si fa la schermata" />
        <SceltaImmagini scegli={(f) => immaginiScelte(f, true)} titolo="Scegli una o più immagini">
          La pagina intera, le schermate a pezzi, la cartolina: anche insieme. Il telefono le legge da solo, gratis; la prima volta scarica il lettore (circa 6 MB).
        </SceltaImmagini>
        {erroreSchermata ? <Perche>{erroreSchermata}</Perche> : null}
        <p className="nota-piccola">Preferisci la cartolina?</p>
        <GuidaPassi passi={PASSI_CARTOLINA} titolo="Come si salva la cartolina" />
        <p className="nota-piccola">La scia la danno solo le barre dei voti: con la sola cartolina resta «da verificare».</p>
        <button className="link-piano" type="button" onClick={() => (nuoviVoti(), setLettura("niente"), setFonte(""), setStime({}), setPasso("dati"))}>
          Non ho immagini: scrivo io i dati
        </button>
        <dl className="ag-serve">
          <div>
            <dt>Dalla pagina intera</dt>
            <dd>nome, marchio, voto, durata, scia, accordi, stagioni, giorno e sera, piramide, la boccetta</dd>
          </div>
          <div>
            <dt>Lo scegli tu dopo</dt>
            <dd>concentrazione (EDT, EDP…), boccetta o campione, ml</dd>
          </div>
          <div>
            <dt>Facoltativi</dt>
            <dd>una tua foto; la piramide, se non è già nelle immagini</dd>
          </div>
        </dl>
      </section>
    );

  if (passo === "dati") {
    const d = { ...Object.fromEntries(Object.entries(stime).filter(([, v]) => v)), ...dubbi(m, misura ? misura.accordi.length : undefined) };
    // una barra misurata senza il nome (non letto): da scrivere guardando la pagina
    if (!d.accordi && lettura !== "in-corso" && m.accordi.some((a) => a.forza && !a.nome.trim())) d.accordi = "Di un accordo non ho letto il nome: scrivilo tu.";
    const b = voti.scia ? sciaDaVoti(voti.scia).bilico : null;
    if (!m.scia && lettura !== "in-corso")
      d.scia = b ? `${b[0]} e ${b[1]} sono quasi pari nei voti: scegli tu.` : `${altraScia ? altraScia + " " : ""}Resta «da verificare»: aggiungi la schermata con le barre di durata e scia.`;
    const pronto = m.nome.trim() && m.marchio.trim() && m.conc;
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("cartolina")}>Trova</Indietro>
        <Passi qui="dati" />
        <h1 className="ag-titolo">Controlla i dati</h1>
        <p className="testo ag-testo">Tocca un valore per cambiarlo. In ambra quello che non torna.</p>
        {cartolinaUrl ? (
          <div className="ag-cartolina">
            <img src={cartolinaUrl} alt="La cartolina scelta" />
            <div>
              <b>{lettura === "in-corso" ? (avanza || "Leggo le scritte") + "…" : "Cartolina letta"}</b>
              <span>
                Barre misurate nel telefono
                {lettura === "letta" ? ", scritte lette nel telefono." : "."}
              </span>
              <StatoLettura lettura={lettura} errore={erroreLettura} riprova={() => void leggiLeScritte()} />
            </div>
          </div>
        ) : null}
        {schermate.length || (lettura === "in-corso" && !cartolinaUrl) ? (
          <p className="ag-lavoro ag-schermate" role="status">
            {lettura === "in-corso" ? avanza + "…" : "Letto dalle schermate: " + schermate.join(", ") + "."}
          </p>
        ) : null}
        {erroreSchermata ? <Perche>{erroreSchermata}</Perche> : null}
        {fonte === "fragella" ? (
          <div className="ag-fragella">
            <p>
              <b>Trovato su Fragella</b>: nome, marchio, concentrazione, piramide e foto. In ambra le stime.
            </p>
          </div>
        ) : null}
        {!voti.scia && lettura !== "in-corso" ? (
          <SceltaImmagini scegli={immaginiScelte} titolo={fonte === "fragella" && !cartolinaUrl ? "Numeri esatti: aggiungi le schermate" : "Aggiungi la schermata di durata e scia"} piccolo>
            {fonte === "fragella" && !cartolinaUrl
              ? "La pagina di Fragrantica, intera o a pezzi, o la cartolina: accordi, stagioni, giorno e sera, voto, durata e scia."
              : "Quella con le barre dei voti, in fondo alla pagina di Fragrantica."}
          </SceltaImmagini>
        ) : null}
        {misura?.dubbi.length ? (
          <ul className="ag-dubbi">
            {misura.dubbi.map((x) => (
              <li key={x}>
                <IconaAttenzione />
                {x}
              </li>
            ))}
          </ul>
        ) : null}

        <CampiDati m={m} cambia={cambia} d={d} nomeDubbio={!m.nome.trim() && lettura !== "in-corso" ? "Serve il nome." : ""} />

        <button className="btn-filo pieno largo" type="button" disabled={!pronto || lettura === "in-corso"} onClick={() => setPasso("foto")}>
          Avanti: la foto
        </button>
        {!pronto ? <p className="nota-piccola centro">Servono nome, marchio e concentrazione.</p> : null}
      </section>
    );
  }

  if (passo === "foto")
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("dati")}>Dati</Indietro>
        <Passi qui="foto" />
        <h1 className="ag-titolo">La foto</h1>
        <SceltaFoto foto={foto} fotoCartolina={fotoCartolina} setFoto={setFoto} nome={m.nome} daScontornare={fotoPagina} />
        <button className="btn-filo pieno largo" type="button" onClick={() => setPasso("piramide")}>
          Avanti: la piramide
        </button>
      </section>
    );

  if (passo === "piramide")
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("foto")}>Foto</Indietro>
        <Passi qui="piramide" />
        <h1 className="ag-titolo">La piramide</h1>
        <Piramide m={m} cambia={cambia} noti={[...new Set((dati?.profumi ?? []).flatMap((p) => p.noteElenco ?? []))]} />
        <button className="btn-filo pieno largo" type="button" onClick={() => setPasso("salva")}>
          Avanti
        </button>
        <button className="link-piano" type="button" onClick={() => (cambia({ piramide: { testa: [], cuore: [], fondo: [] } }), setPasso("salva"))}>
          Salta: entra senza piramide
        </button>
      </section>
    );

  if (passo === "salva") {
    const piramide = m.piramide.testa.length + m.piramide.cuore.length + m.piramide.fondo.length > 0;
    const stagioni = STAG.some((k) => m.stagioni[k]);
    return (
      <section className="aggiungi">
        <Indietro a={() => setPasso("piramide")}>Piramide</Indietro>
        <Passi qui="salva" />
        <h1 className="ag-titolo">La tua boccetta</h1>
        <div className="ag-riepilogo">
          {foto ? <img src={foto.anteprima} alt="" /> : <span className="senza-foto" aria-hidden="true" />}
          <div>
            <b>{m.nome}</b>
            <span>{[m.marchio, m.conc, m.genere && (m.genere === "unisex" ? "unisex" : "da " + m.genere)].filter(Boolean).join(" · ")}</span>
            <ul className="ag-spunte">
              <Spunta si={stagioni}>{stagioni ? "Voti, accordi e stagioni" : "Senza stagioni: Consigliami lo salta"}</Spunta>
              <Spunta si={!!foto}>{foto ? (foto.da === "cartolina" ? "Foto dalla cartolina" : foto.da === "fragella" ? "Foto da Fragella" : foto.da === "pagina" ? "Foto dalla schermata" : "La tua foto") : "Senza foto"}</Spunta>
              <Spunta si={piramide}>{piramide ? "Piramide" : "Senza piramide"}</Spunta>
            </ul>
          </div>
        </div>
        <Ricontrolla m={m} voti={voti} fatto={controllato} segna={setControllato} />
        <Possesso v={possesso} cambia={setPossesso} />
        <p className="ag-avviso">
          <IconaInfo />
          <span>
            Entra nella <b>tua vetrina</b>, e la scheda resta in Sillage: chi lo cerca dopo lo trova già pronto. Nelle vetrine degli altri non compare.
          </span>
        </p>
        <button className="btn-filo pieno largo" type="button" disabled={salvo || !controllato} onClick={() => salva(true)}>
          {salvo ? "Salvo…" : "Salva"}
        </button>
        {!controllato ? <p className="nota-piccola centro">Prima conferma il controllo con Fragrantica, qui sopra.</p> : null}
      </section>
    );
  }

  // fatto
  return (
    <section className="aggiungi">
      <p className="incisa">Aggiungi profumo</p>
      {esito?.errore ? (
        <>
          <h1 className="ag-titolo">Non è entrato</h1>
          <p className="testo">Il database ha risposto: {esito.errore}</p>
          <button className="btn-filo largo" type="button" onClick={() => setPasso(scelta ? "presente" : "salva")}>
            Torna indietro
          </button>
        </>
      ) : esito?.inCoda ? (
        <>
          <h1 className="ag-titolo">In attesa di rete</h1>
          <p className="testo">
            <b>{esito.nome}</b> è salvato su questo telefono: entra nella tua vetrina appena torna la rete, da solo.
          </p>
          <Link className="btn-filo largo" to="/collezione">
            Alla collezione
          </Link>
        </>
      ) : (
        <>
          <h1 className="ag-titolo">Nella tua vetrina</h1>
          <p className="testo">
            <b>{esito?.nome}</b> è in Sillage.
          </p>
          <button className="btn-filo pieno largo" type="button" onClick={() => vai("/profumo/" + esito?.id)}>
            Vai alla scheda
          </button>
          <button
            className="link-piano"
            type="button"
            onClick={() => {
              cliente.current = nuovoCliente();
              setM(moduloVuoto());
              setMisura(null);
              setFoto(null);
              setFotoCartolina(null);
              setCartolinaUrl("");
              setScelta(null);
              setFonte("");
              setStime({});
              setEsito(null);
              nuoviVoti();
              setControllato(false);
              setLettura("niente");
              cartolina.current = null;
              setPossesso({ tipo: "full", ml: "", note: "" });
              setPasso("cerca");
            }}
          >
            Aggiungine un altro
          </button>
        </>
      )}
    </section>
  );
}

// ── i pezzi ──

/** I campi della scheda (nome, numeri, accordi, stagioni, giorno, occasioni, carattere): in «Aggiungi profumo» e in
    «Correggi». `corretto`: le colonne già corrette, i loro riquadri in ottone. */
export function CampiDati({
  m,
  cambia,
  d,
  nomeDubbio = "",
  corretto
}: {
  m: Modulo;
  cambia: (c: Partial<Modulo>) => void;
  d: Record<string, string>;
  nomeDubbio?: string;
  corretto?: readonly string[] | null;
}) {
  return (
    <>
    <Blocco titolo="Il profumo" corretto={riquadroCorretto(corretto, "profumo")}>
      <div className="ag-campi">
        <Campo et="Nome" largo grande v={m.nome} cambia={(nome) => cambia({ nome })} dubbio={nomeDubbio} />
        <Campo et="Marchio" v={m.marchio} cambia={(marchio) => cambia({ marchio })} />
        <div className="ag-campo">
          <label htmlFor="ag-genere">Genere</label>
          <select id="ag-genere" value={m.genere} onChange={(e) => cambia({ genere: e.target.value })}>
            <option value="">—</option>
            <option value="uomo">da uomo</option>
            <option value="donna">da donna</option>
            <option value="unisex">unisex</option>
          </select>
        </div>
        <div className={"ag-campo largo" + (d.conc ? " dubbio" : "")}>
          <span className="ag-et">Concentrazione</span>
          <div className="chips" role="group" aria-label="Concentrazione">
            {CONCENTRAZIONI.map((c) => (
              <button key={c} type="button" className={"chip" + (d.conc ? " dubbio" : "")} aria-pressed={m.conc === c} onClick={() => cambia({ conc: c })}>
                {c}
              </button>
            ))}
          </div>
          {d.conc ? <Perche>{d.conc}</Perche> : null}
        </div>
        <Campo et="Voto" v={m.voto} cambia={(voto) => cambia({ voto })} dubbio={d.voto} decimale />
        <Campo et="Voti" v={m.voti} cambia={(voti) => cambia({ voti })} numero />
        <Campo et="Durata (ore)" v={m.durata} cambia={(durata) => cambia({ durata })} numero dubbio={d.durata} />
        <div className={"ag-campo largo" + (d.scia ? " dubbio" : "")}>
          <span className="ag-et">Scia</span>
          <div className="chips" role="group" aria-label="Scia">
            {/* un valore fuori dai quattro di Fragrantica (scritto a mano, prima) resta visibile */}
            {[...NOMI_SCIA, ...(m.scia && !NOMI_SCIA.includes(m.scia) ? [m.scia] : [])].map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={m.scia === s} onClick={() => cambia({ scia: m.scia === s ? "" : s })}>
                {s}
              </button>
            ))}
          </div>
          {d.scia ? <Perche>{d.scia}</Perche> : null}
        </div>
      </div>
    </Blocco>

    <Blocco titolo="Accordi" scala="forza" corretto={riquadroCorretto(corretto, "accordi")}>
      <ul className="ag-righe">
        {m.accordi.map((a, i) => (
          <li key={i}>
            <input
              className="ag-n"
              value={a.nome}
              placeholder={"Accordo " + (i + 1)}
              aria-label={"Accordo " + (i + 1)}
              onChange={(e) => cambia({ accordi: m.accordi.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
            />
            <span className="traccia">
              <i style={{ "--w": Math.min(100, Number(a.forza) || 0) + "%" } as CSSProperties} />
            </span>
            <input
              className="ag-v"
              inputMode="numeric"
              value={a.forza}
              aria-label={"Forza di " + (a.nome || "accordo " + (i + 1))}
              onChange={(e) => cambia({ accordi: m.accordi.map((x, j) => (j === i ? { ...x, forza: e.target.value } : x)) })}
            />
          </li>
        ))}
      </ul>
      {d.accordi ? <Perche>{d.accordi}</Perche> : null}
    </Blocco>

    <Blocco titolo="Stagioni" scala="su 100" corretto={riquadroCorretto(corretto, "stagioni")}>
      <ul className="ag-righe">
        {STAG.map((k) => (
          <li key={k} className={d.stagioni ? "dubbio" : ""}>
            <span className="ag-n fisso">{k[0].toUpperCase() + k.slice(1)}</span>
            <span className="traccia">
              <i style={{ "--w": Math.min(100, Number(m.stagioni[k]) || 0) + "%" } as CSSProperties} />
            </span>
            <input
              className="ag-v"
              inputMode="numeric"
              value={m.stagioni[k]}
              aria-label={k}
              onChange={(e) => cambia({ stagioni: { ...m.stagioni, [k]: e.target.value } })}
            />
          </li>
        ))}
      </ul>
      {d.stagioni ? <Perche>{d.stagioni}</Perche> : null}
      {!STAG.some((k) => m.stagioni[k]) ? <p className="nota-piccola">Senza stagioni Consigliami non lo propone finché non le aggiungi.</p> : null}
    </Blocco>

    <Blocco titolo="Giorno e notte" corretto={riquadroCorretto(corretto, "giorno")}>
      <div className="ag-giorno">
        <label htmlFor="ag-g">Giorno</label>
        <input id="ag-g" className="ag-v" inputMode="numeric" value={m.giorno} onChange={(e) => cambia({ giorno: e.target.value })} />
        <span className="ag-asta">
          <b style={{ width: Math.min(100, Number(m.giorno) || 0) + "%" }} />
        </span>
        <span>{m.giorno ? 100 - (Number(m.giorno) || 0) + " Notte" : "Notte"}</span>
      </div>
      {d.giorno ? <Perche>{d.giorno}</Perche> : null}
    </Blocco>

    <Blocco titolo="Occasioni" scala="proposte, cambiale" corretto={riquadroCorretto(corretto, "occasioni")}>
      <div className="chips">
        {OCCASIONI.map((o) => (
          <button
            key={o}
            type="button"
            className="chip"
            aria-pressed={m.occasioni.includes(o)}
            onClick={() => cambia({ occasioni: m.occasioni.includes(o) ? m.occasioni.filter((x) => x !== o) : [...m.occasioni, o] })}
          >
            {NOMI_OCC[o]}
          </button>
        ))}
      </div>
    </Blocco>

    <Blocco titolo="Carattere" scala="proposto" corretto={riquadroCorretto(corretto, "carattere")}>
      <div className="chips">
        {(["blu", "verde", "rosso"] as Colore[]).map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={m.colore === c} onClick={() => cambia({ colore: c })}>
            <i className={"ag-gemma " + c} aria-hidden="true" />
            {NOMI_COLORE[c]}
          </button>
        ))}
      </div>
      <div className="ag-campi">
        <Campo et="Famiglia (facoltativa)" largo v={m.famiglia} cambia={(famiglia) => cambia({ famiglia })} />
        <Campo et="Link Fragrantica (facoltativo)" largo v={m.fragrantica} cambia={(fragrantica) => cambia({ fragrantica })} />
      </div>
    </Blocco>
    </>
  );
}

function Cerca({ perId, prendi, nuovo }: { perId: Map<number, Profumo>; prendi: (s: SchedaComune) => void; nuovo: (q: string) => void }) {
  const [q, setQ] = useState("");
  const [schede, setSchede] = useState<SchedaComune[] | null>(null);
  const [errore, setErrore] = useState("");
  useEffect(() => {
    catalogoComune()
      .then(setSchede)
      .catch((e: Error) => setErrore(navigator.onLine === false ? "senza rete" : e.message));
  }, []);
  const trovate = useMemo(() => {
    const t = norm(q.trim());
    if (!t || !schede) return [];
    return schede.filter((s) => norm(s.brand + " " + s.name + " " + s.conc).includes(t) || norm(s.name + " " + s.brand).includes(t)).slice(0, 12);
  }, [q, schede]);
  return (
    <section className="aggiungi">
      <Link className="ag-indietro" to="/altro">
        <IconaIndietro />
        Altro
      </Link>
      <p className="incisa">Sillage · la tua vetrina</p>
      <h1 className="titolo-pagina">Aggiungi profumo</h1>
      <div className="filo-ottone" />
      <p className="testo ag-testo">Scrivi il nome: se è già in Sillage lo prendi con tutti i suoi dati.</p>
      <label className="cerca ag-cerca">
        <IconaCerca />
        <span className="vh">Nome o marchio</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome o marchio" autoComplete="off" />
      </label>
      {errore ? (
        <p className="nota-piccola">{errore === "senza rete" ? "Senza rete non posso cercare tra le schede di Sillage." : "Non riesco a leggere le schede: " + errore}</p>
      ) : !schede && q ? (
        <p className="nota-piccola">Cerco…</p>
      ) : q && !trovate.length ? (
        <p className="nota-piccola">Non è ancora in Sillage.</p>
      ) : null}
      <ul className="ag-risultati">
        {trovate.map((s) => {
          const mio = perId.has(s.id);
          const dentro = (
            <>
              <img src={immagine(comeProfumo(s))} alt="" />
              <span>
                <span className="ag-ris-nome">
                  {s.name}
                  <small>{s.conc}</small>
                </span>
                <span className="ag-ris-marca">{s.brand}</span>
              </span>
              {mio ? (
                <span className="ag-ris-stato">Già nella tua vetrina</span>
              ) : (
                <span className="ag-ris-stato prendi">
                  Prendi
                  <IconaAvanti />
                </span>
              )}
            </>
          );
          return (
            <li key={s.id}>
              {mio ? (
                <div className="ag-ris gia">{dentro}</div>
              ) : (
                <button type="button" className="ag-ris" onClick={() => prendi(s)}>
                  {dentro}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="ag-oppure">Non c'è?</p>
      <button className="btn-filo largo" type="button" onClick={() => nuovo(q.trim())}>
        <span aria-hidden="true">+</span> Profumo nuovo
      </button>
      <p className="nota-piccola centro">Lo cerco nel catalogo mondiale, o lo aggiungi con le schermate di Fragrantica.</p>
    </section>
  );
}

/** Cerca su Fragella (dal ponte): sei profumi al più, da toccare. Una ricerca costa una richiesta del piano di
    Fragella: parte solo col tasto, mai lettera per lettera. */
function TrovaFuori({ iniziale, scegli }: { iniziale: string; scegli: (f: DaFragella) => void }) {
  const [q, setQ] = useState(iniziale);
  const [stato, setStato] = useState<"" | "cerco" | "fatto">("");
  const [risultati, setRisultati] = useState<DaFragella[]>([]);
  const [errore, setErrore] = useState("");
  async function cerca() {
    if (q.trim().length < 3) return setErrore("Scrivi almeno tre lettere.");
    setStato("cerco");
    setErrore("");
    try {
      const r = await cercaFuori(q.trim());
      setRisultati(r.risultati);
      if (r.errore) setErrore(r.spenta ? "La ricerca nel catalogo mondiale non è ancora attiva: usa la cartolina." : "Fragella: " + r.errore);
    } catch {
      setErrore(navigator.onLine === false ? "Senza rete non posso cercare." : "Non riesco a cercare adesso: usa la cartolina.");
    }
    setStato("fatto");
  }
  return (
    <div className="ag-fuori">
      <p className="testo ag-testo">Cercalo nel catalogo mondiale: nome, marchio, piramide e foto arrivano da soli.</p>
      <form
        className="ag-fuori-cerca"
        onSubmit={(e) => {
          e.preventDefault();
          void cerca();
        }}
      >
        <label className="cerca ag-cerca">
          <IconaCerca />
          <span className="vh">Nome e marchio</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome e marchio" autoComplete="off" enterKeyHint="search" />
        </label>
        <button className="btn-filo pieno" type="submit" disabled={stato === "cerco"}>
          {stato === "cerco" ? "Cerco…" : "Cerca"}
        </button>
      </form>
      {errore ? <p className="nota-piccola">{errore}</p> : stato === "fatto" && !risultati.length ? <p className="nota-piccola">Non lo trovo: prova con meno parole, o usa la cartolina.</p> : null}
      <ul className="ag-risultati">
        {risultati.map((f) => (
          <li key={f.id + f.nome}>
            <button type="button" className="ag-ris" onClick={() => scegli(f)}>
              {f.foto ? <img src={f.foto} alt="" loading="lazy" /> : <span className="senza-foto" aria-hidden="true" />}
              <span>
                <span className="ag-ris-nome">
                  {f.nome}
                  <small>{[f.conc, f.anno].filter(Boolean).join(" · ")}</small>
                </span>
                <span className="ag-ris-marca">{f.marchio}</span>
              </span>
              <span className="ag-ris-stato prendi">
                Questo
                <IconaAvanti />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SceltaFoto({
  foto,
  fotoCartolina,
  setFoto,
  nome,
  attuale = "",
  daScontornare = null
}: {
  foto: Foto | null;
  fotoCartolina: Foto | null;
  setFoto: (f: Foto | null) => void;
  nome: string;
  /** «Correggi»: la foto di adesso, che resta se non se ne sceglie un'altra */
  attuale?: string;
  /** la boccetta presa da una schermata scura: si scontorna se la si sceglie */
  daScontornare?: Blob | null;
}) {
  const [lavoro, setLavoro] = useState<{ testo: string; pct: number | null } | null>(null);
  const [errore, setErrore] = useState("");
  async function tua(file: Blob, da: "tua" | "pagina" = "tua") {
    setErrore("");
    setLavoro({ testo: "Preparo lo scontorno", pct: null });
    try {
      const { scontorna } = await import("../cartolina/scontorna");
      const img = await scontorna(file, (testo, pct) => setLavoro({ testo, pct }));
      setFoto({ ...(await fotoPerIlPonte(img)), da });
    } catch (e) {
      setErrore(navigator.onLine === false ? "Senza rete non posso scaricare lo scontorno la prima volta." : "Lo scontorno non è riuscito: " + (e as Error).message);
    } finally {
      setLavoro(null);
    }
  }
  return (
    <>
      <Scena src={foto?.anteprima ?? attuale} alt={"Boccetta di " + nome} />
      {lavoro ? (
        <p className="ag-lavoro" role="status">
          {lavoro.testo}
          {lavoro.pct !== null ? ` · ${lavoro.pct}%` : "…"}
        </p>
      ) : null}
      {errore ? <Perche>{errore}</Perche> : null}
      <div className="ag-due" role="group" aria-label="Quale foto">
        {fotoCartolina ? (
          <button type="button" className="ag-opzione" aria-pressed={!!foto && foto.da === fotoCartolina.da} onClick={() => setFoto(fotoCartolina)}>
            <IconaSi />
            <b>Questa</b>
            <span>{fotoCartolina.da === "fragella" ? "Da Fragella, già scontornata." : fotoCartolina.da === "pagina" ? "Presa dalla schermata, già scontornata." : "Presa dalla cartolina, già scontornata."}</span>
          </button>
        ) : attuale ? (
          <button type="button" className="ag-opzione" aria-pressed={!foto} onClick={() => setFoto(null)}>
            <IconaSi />
            <b>Questa</b>
            <span>La foto di adesso.</span>
          </button>
        ) : (
          <button type="button" className="ag-opzione" aria-pressed={!foto} onClick={() => setFoto(null)}>
            <IconaX />
            <b>Per ora niente</b>
            <span>La boccetta resta disegnata: la foto si può mettere dopo.</span>
          </button>
        )}
        {daScontornare && !fotoCartolina ? (
          <button type="button" className="ag-opzione" aria-pressed={foto?.da === "pagina"} disabled={!!lavoro} onClick={() => void tua(daScontornare, "pagina")}>
            <IconaFoto />
            <b>Dalla schermata</b>
            <span>La boccetta della pagina di Fragrantica: la scontorno nel telefono.</span>
          </button>
        ) : null}
        <label className="ag-opzione" data-scelta={foto?.da === "tua"}>
          <input
            type="file"
            accept="image/*"
            className="vh"
            disabled={!!lavoro}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void tua(f);
            }}
          />
          <IconaFoto />
          <b>Una tua foto</b>
          <span>Scattala o sceglila: la scontorno nel telefono.</span>
        </label>
      </div>
      <p className="nota-piccola">La prima volta che scontorna una foto il telefono scarica lo scontorno (circa 44 MB): meglio col Wi-Fi.</p>
    </>
  );
}

export function Piramide({ m, cambia, noti, corretto }: { m: Modulo; cambia: (c: Partial<Modulo>) => void; noti: string[]; corretto?: boolean }) {
  const [stato, setStato] = useState<"" | "leggo" | string>("");
  const [nuova, setNuova] = useState<{ livello: keyof Modulo["piramide"]; testo: string } | null>(null);
  async function schermata(file: File) {
    setStato("leggo");
    try {
      const d = await noteDellaSchermata(await apri(file), noti);
      if (!d.testa.length && !d.cuore.length && !d.fondo.length) return setStato("Non trovo note in questa schermata: scrivile tu, o prova con un'altra.");
      cambia({ piramide: d });
      setStato("");
    } catch {
      setStato(navigator.onLine === false ? "La prima volta il lettore si scarica: serve la rete. Scrivi tu le note o riprova dopo." : "Non sono riuscito a leggerla: scrivi tu le note.");
    }
  }
  const togli = (l: keyof Modulo["piramide"], i: number) => cambia({ piramide: { ...m.piramide, [l]: m.piramide[l].filter((_, j) => j !== i) } });
  return (
    <>
      <p className="testo ag-testo">Facoltativa. Sillage legge le note da una schermata di Fragrantica.</p>
      <GuidaPassi passi={PASSI_PIRAMIDE} titolo="La schermata della piramide" />
      <p className="nota-piccola">Va bene chiara o scura. Le note che non entrano nella schermata le aggiungi a mano.</p>
      <label className="btn-filo largo">
        <input
          type="file"
          accept="image/*"
          className="vh"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void schermata(f);
          }}
        />
        <IconaFoto />
        Scegli la schermata
      </label>
      {stato === "leggo" ? (
        <p className="ag-lavoro" role="status">
          Leggo la schermata…
        </p>
      ) : stato ? (
        <Perche>{stato}</Perche>
      ) : null}
      <Blocco titolo="Note" scala="cambiale" corretto={corretto}>
        {(["testa", "cuore", "fondo"] as const).map((l) => (
          <div className="ag-livello" key={l}>
            <b>{l[0].toUpperCase() + l.slice(1)}</b>
            <div className="chips">
              {m.piramide[l].map((n, i) => (
                <span className="ag-nota" key={n + i}>
                  {n}
                  <button type="button" aria-label={"Togli " + n} onClick={() => togli(l, i)}>
                    <IconaX />
                  </button>
                </span>
              ))}
              {nuova?.livello === l ? (
                <form
                  className="ag-nuova"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (nuova.testo.trim()) cambia({ piramide: { ...m.piramide, [l]: [...m.piramide[l], nuova.testo.trim()] } });
                    setNuova(null);
                  }}
                >
                  <input autoFocus value={nuova.testo} aria-label={"Nota di " + l} onChange={(e) => setNuova({ livello: l, testo: e.target.value })} onBlur={(e) => e.currentTarget.form?.requestSubmit()} />
                </form>
              ) : (
                <button type="button" className="ag-piu" onClick={() => setNuova({ livello: l, testo: "" })}>
                  + nota
                </button>
              )}
            </div>
          </div>
        ))}
      </Blocco>
    </>
  );
}

/** Una o più immagini di Fragrantica dal rullino, in qualunque combinazione. */
function SceltaImmagini({ scegli, titolo, piccolo, children }: { scegli: (f: File[]) => Promise<void>; titolo: string; piccolo?: boolean; children: ReactNode }) {
  return (
    <label className={"ag-rullino" + (piccolo ? " piccolo" : "")}>
      <input
        type="file"
        accept="image/*"
        multiple
        className="vh"
        onChange={(e) => {
          const f = [...(e.target.files ?? [])];
          e.target.value = ""; // la stessa immagine si può riscegliere
          if (f.length) void scegli(f);
        }}
      />
      <IconaFoto />
      <b>{titolo}</b>
      <span>{children}</span>
    </label>
  );
}

/** L'ultimo controllo prima di Salva: scia, durata e note accanto alla pagina di Fragrantica. */
function Ricontrolla({ m, voti, fatto, segna }: { m: Modulo; voti: { durata: Voti | null; scia: Voti | null }; fatto: boolean; segna: (v: boolean) => void }) {
  const link = /^https:\/\/([a-z]+\.)?fragrantica\.[a-z.]+\//i.test(m.fragrantica.trim())
    ? m.fragrantica.trim()
    : "https://www.fragrantica.it/search/?query=" + encodeURIComponent([m.nome, m.marchio].filter(Boolean).join(" "));
  const elenco = (voci: readonly string[], v: Voti | null) => (v ? voci.map((x, i) => `${x} ${v.numeri ? v.numeri[i] : v.barre[i] + "%"}`).join(" · ") : "");
  const note = [["Testa", m.piramide.testa], ["Cuore", m.piramide.cuore], ["Fondo", m.piramide.fondo]] as const;
  return (
    <Blocco titolo="Ricontrolla con Fragrantica">
      <dl className="ag-ricontrolla">
        <div className={m.scia ? "" : "dubbio"}>
          <dt>Scia</dt>
          <dd>
            <b>{m.scia || "da verificare"}</b>
            {voti.scia ? <small>Voti: {elenco(VOCI_SCIA, voti.scia)}</small> : <small>{m.scia ? "Scelta da te, senza i voti." : "Mancano i voti: resta segnata così finché non la correggi."}</small>}
          </dd>
        </div>
        <div className={m.durata ? "" : "dubbio"}>
          <dt>Durata</dt>
          <dd>
            <b>{m.durata ? m.durata + " ore" : "manca"}</b>
            {voti.durata ? <small>Voti: {elenco(VOCI_DURATA, voti.durata)}</small> : null}
          </dd>
        </div>
        <div>
          <dt>Note</dt>
          <dd>
            {note.some(([, n]) => n.length) ? note.filter(([, n]) => n.length).map(([k, n]) => <span key={k}>{k}: {n.join(", ")}</span>) : <b>nessuna piramide</b>}
          </dd>
        </div>
      </dl>
      <a className="link-piano" href={link} target="_blank" rel="noreferrer">
        Apri su Fragrantica
      </a>
      <button type="button" className="chip ag-conferma" aria-pressed={fatto} onClick={() => segna(!fatto)}>
        {fatto ? <IconaSi /> : null}
        Ho controllato, è giusto
      </button>
    </Blocco>
  );
}

export function Possesso({
  v,
  cambia
}: {
  v: { tipo: "full" | "campione"; ml: string; note: string };
  cambia: (x: { tipo: "full" | "campione"; ml: string; note: string }) => void;
}) {
  const misure = v.tipo === "campione" ? ["1", "2", "5", "10"] : ["30", "50", "100", "200"];
  const altro = v.ml !== "" && !misure.includes(v.ml);
  return (
    <>
      <Blocco titolo="Cosa hai">
        <div className="chips">
          <button type="button" className="chip" aria-pressed={v.tipo === "full"} onClick={() => cambia({ ...v, tipo: "full", ml: "" })}>
            Boccetta
          </button>
          <button type="button" className="chip" aria-pressed={v.tipo === "campione"} onClick={() => cambia({ ...v, tipo: "campione", ml: "" })}>
            Campione
          </button>
        </div>
      </Blocco>
      <Blocco titolo="Millilitri" scala="facoltativo">
        <div className="chips">
          {misure.map((x) => (
            <button key={x} type="button" className="chip" aria-pressed={v.ml === x} onClick={() => cambia({ ...v, ml: v.ml === x ? "" : x })}>
              {x}
            </button>
          ))}
          <input
            className={"chip ag-altro-ml" + (altro ? " pieno" : "")}
            inputMode="decimal"
            placeholder="Altro"
            aria-label="Altri millilitri"
            value={altro ? v.ml : ""}
            onChange={(e) => cambia({ ...v, ml: e.target.value.replace(/[^\d,.]/g, "") })}
          />
        </div>
      </Blocco>
      <Blocco titolo="Le tue note" scala="facoltativo">
        <div className="ag-campi">
          <Campo et="Note personali" largo v={v.note} cambia={(note) => cambia({ ...v, note })} segnaposto="Come lo porti, a chi piace…" />
        </div>
      </Blocco>
    </>
  );
}

export function Scena({ src, alt, piccola = false }: { src: string; alt: string; piccola?: boolean }) {
  return (
    <div className={"ag-scena" + (piccola ? " piccola" : "")}>
      <span className="ag-fascio" />
      {src ? <img className="ag-boccetta" src={src} alt={alt} /> : <span className="ag-boccetta senza-foto" aria-hidden="true" />}
      <span className="ag-piedistallo" />
    </div>
  );
}

function StatoLettura({ lettura, errore, riprova }: { lettura: Lettura; errore: string; riprova: () => void }) {
  if (lettura === "letta") return <span className="ag-ok">Scritte lette: controllale qui sotto.</span>;
  if (lettura === "senza-rete")
    return (
      <span className="ag-ambra">
        La prima volta il lettore si scarica: serve la rete. Scrivi tu nome e numeri, o{" "}
        <button type="button" className="ag-riprova" onClick={riprova}>
          riprova a leggere
        </button>
        .
      </span>
    );
  if (lettura === "errore")
    return (
      <span className="ag-ambra">
        {errore || "La lettura non è riuscita"}.{" "}
        <button type="button" className="ag-riprova" onClick={riprova}>
          Riprova
        </button>
      </span>
    );
  return null;
}

function Passi({ qui }: { qui: Passo }) {
  const i = PASSI.findIndex(([p]) => p === qui);
  return (
    <ol className="ag-passi" aria-label="Passi">
      {PASSI.map(([p, t], j) => (
        <li key={p} className={j < i ? "fatto" : j === i ? "qui" : ""} aria-current={j === i ? "step" : undefined}>
          {t}
        </li>
      ))}
    </ol>
  );
}

export function Indietro({ a, children }: { a: () => void; children: ReactNode }) {
  return (
    <button type="button" className="ag-indietro" onClick={a}>
      <IconaIndietro />
      {children}
    </button>
  );
}

export function Blocco({ titolo, scala, corretto, children }: { titolo: string; scala?: string; corretto?: boolean; children: ReactNode }) {
  return (
    <section className={"sez" + (corretto ? " ag-corretto" : "")}>
      <div className="sez-testa">
        <h3>{titolo}</h3>
        <i className="linea" />
        {corretto ? <span className="scala ag-da-te">corretto da te</span> : scala ? <span className="scala">{scala}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function Campo({
  et,
  v,
  cambia,
  largo,
  grande,
  dubbio,
  numero,
  decimale,
  segnaposto
}: {
  et: string;
  v: string;
  cambia: (v: string) => void;
  largo?: boolean;
  grande?: boolean;
  dubbio?: string;
  numero?: boolean;
  decimale?: boolean;
  segnaposto?: string;
}) {
  const id = "ag-" + et.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <div className={"ag-campo" + (largo ? " largo" : "") + (dubbio ? " dubbio" : "")}>
      <label htmlFor={id}>{et}</label>
      <input
        id={id}
        className={grande ? "grande" : ""}
        value={v}
        placeholder={segnaposto}
        inputMode={decimale ? "decimal" : numero ? "numeric" : undefined}
        onChange={(e) => cambia(e.target.value)}
      />
      {dubbio ? <Perche>{dubbio}</Perche> : null}
    </div>
  );
}

export const Perche = ({ children }: { children: ReactNode }) => (
  <p className="ag-perche">
    <IconaAttenzione />
    <span>{children}</span>
  </p>
);
const Spunta = ({ si, children }: { si: boolean; children: ReactNode }) => (
  <li className={si ? "" : "manca"}>
    {si ? <IconaSi /> : <IconaX />}
    {children}
  </li>
);
const IconaFoto = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="14" rx="1" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M20.5 15.5l-5-5-8 8.5" />
  </svg>
);
const IconaAttenzione = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.5h.01" />
  </svg>
);
export const IconaInfo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.5h.01" />
  </svg>
);
