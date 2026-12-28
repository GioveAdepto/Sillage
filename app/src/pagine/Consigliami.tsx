import type { Profumo } from "../tipi";
import { Link, useSearchParams } from "react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDati } from "../dati";
import { useMeteo } from "../meteo-contesto";
import { adesso, concPerEsteso, eCampione, nr } from "../profumo";
import { CIELI, finestraMeteo, piovosa, type Finestra, type OraMeteo } from "../meteo";
import { ORA_PER_OCCASIONE, candidati, delGiorno, semeDi, senzaFiltri, eOccasione, giornoPer, inizioPer, maiuscola, occasioneDelGiorno, occasioneProbabile, type Candidato, type Occasione, type Quando } from "../consiglio";
import Piedistallo from "../componenti/Piedistallo";
import { GRUPPI, SITUAZIONI, SITUAZIONE_DI_OCCASIONE, VELOCI, situazioneDi } from "../situazioni";
import { IconaX } from "../componenti/Icone";
import { fasciaDi } from "../componenti/Luce";
import { useAura } from "../componenti/Aura";
import { LoMetto } from "../diario/pezzi";
import { ricettaPer } from "../viste/osare";
import { vediIn } from "../componenti/Tessera";
import { useAvviso } from "../componenti/Avvisi";
import { oggiISO } from "../diario/coda";
import { Mini } from "../componenti/comuni";
import { useDiario } from "../diario/uso";
import { Boccetta, useTitolo } from "../componenti/comuni";

/* Consigliami: oggi, stasera, domani o uno dei giorni dopo (fin dove arriva il meteo), e l'occasione. La prima scelta sul piedistallo con i suoi motivi,
   quattro alternative, e le ore che il profumo passerà sulla pelle. Il punteggio è in consiglio.ts.
   Le scelte stanno nell'indirizzo (#/consigliami?quando=domani&occ=ufficio, o quando=2026-12-03): nessuna memoria tra
   un'apertura e l'altra. «Lo metto oggi» arriva col Diario (tappa 3). */

const QUANDO: [Quando, string][] = [
  ["oggi", "Oggi"],
  ["stasera", "Stasera"],
  ["domani", "Domani"]
];
/* I giorni dopo domani (richiesta dell'utente del 30/11, come «Per quando» in CheMetto): da dopodomani fino a
   GIORNI_AVANTI, cioè dentro le previsioni di Open-Meteo (8 giorni, meteo.ts). Dal quarto giorno la previsione è
   incerta e conta meno (consiglio.ts, `incerto`); più in là non si offre: il meteo non sarebbe attendibile. */
const GIORNI_AVANTI = 6;
const GIORNI_BREVI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
function giorniDopo(oggi = new Date()) {
  return Array.from({ length: GIORNI_AVANTI - 1 }, (_, i) => {
    const d = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + i + 2);
    return { iso: oggiISO(d), lbl: maiuscola(GIORNI_BREVI[d.getDay()]) + " " + d.getDate(), incerto: i + 2 >= 4 };
  });
}
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const ROMANI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export default function Consigliami() {
  const { dati, numeri, carica } = useDati();
  const { meteo, conPosto, cercando, ora, chiedi, scorda } = useMeteo();
  const { diario, versione } = useDiario();
  const [par, setPar] = useSearchParams();
  useTitolo("Consigliami · Sillage");

  const dopo = giorniDopo();
  const q = par.get("quando");
  // un giorno più in là, solo fra quelli offerti (un link vecchio torna a oggi)
  const giorno = dopo.find((g) => g.iso === q) ?? null;
  // la situazione («Dove vai?», le stesse di CheMetto: situazioni.ts) decide l'occasione del punteggio; un link vecchio
  // con solo `occ=` mostra la situazione che la rappresenta
  const sitScelta = situazioneDi(par.get("sit"));
  const [doveVai, setDoveVai] = useState(false);
  const occ: Occasione = sitScelta
    ? sitScelta.occasione
    : eOccasione(par.get("occ"))
    ? (par.get("occ") as Occasione)
    : giorno
      ? occasioneDelGiorno(giorno.iso)
      : occasioneProbabile(q === "domani" ? "domani" : q === "stasera" ? "stasera" : "oggi", meteo);
  const quando: Quando | Date = giorno ? giornoPer(giorno.iso, occ) : q === "domani" ? "domani" : q === "stasera" ? "stasera" : "oggi";
  const puoMettere = quando === "oggi" || quando === "stasera";
  const imposta = (cambi: Record<string, string | null>) => {
    const n = new URLSearchParams(par);
    for (const [k, v] of Object.entries(cambi)) {
      if (v == null) n.delete(k);
      else n.set(k, v);
    }
    setPar(n, { replace: true, preventScrollReset: true });
  };
  const sit = sitScelta ?? situazioneDi(SITUAZIONE_DI_OCCASIONE[occ])!;
  // le pillole stanno su una riga: le solite, più quella scelta se è un'altra
  const pillole = VELOCI.includes(sit.value) ? VELOCI : [...VELOCI, sit.value];
  // una situazione di sera scelta per oggi vale per stasera
  const scegliSit = (v: string) => {
    const x = situazioneDi(v);
    imposta({ sit: v, occ: null, ...(x?.momento === "sera" && !giorno && q !== "domani" ? { quando: "stasera" } : {}) });
  };

  // «ora» cambia ogni cinque minuti e quando arriva il meteo: la classifica si ricalcola
  const { lista, libero, da, a } = useMemo(() => {
    const da = inizioPer(quando, occ);
    // il diario aggiunge solo una frase ai campioni mai indossati: il punteggio non cambia
    const maiIndossato = (id: number) => diario.giorniDa(id) === null;
    // il motore equilibrato: il tono della situazione nel punteggio, e i cinque del giorno (quasi pari a rotazione con
    // la data, diversi tra loro): lo stesso seme di CheMetto (ponte/outfit.ts), così le due app dicono la stessa cosa
    const tono = sit.tono ?? null;
    const lista = dati ? delGiorno(candidati(dati.profumi, occ, quando, { meteo, maiIndossato, tono }), semeDi(da, occ, tono)) : [];
    // «Senza filtri»: il migliore di stagione che non guarda occasione e giorno/sera, fuori dai cinque già mostrati
    const libero = dati && lista.length ? senzaFiltri(dati.profumi, occ, quando, { meteo, tono }, lista.slice(0, 5).map((c) => c.p.id))[0] ?? null : null;
    return { lista, libero, da, a: adesso(da, meteo) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dati, occ, sit.value, q, giorno?.iso, meteo, ora, versione]);

  useAura(lista[0]?.p);
  if (!dati)
    return (
      <section className="segnaposto">
        <p className="incisa">Consigliami</p>
        <h1 className="titolo-pagina">{carica ? "Un momento…" : "Senza collezione"}</h1>
        <div className="filo-ottone" />
        {carica ? null : <p className="testo">Per consigliare serve la collezione: apri l'app una volta con la rete.</p>}
      </section>
    );

  // la giornata intera, per la riga sotto il titolo: il resto di oggi fino a mezzanotte, o un giorno dopo dalle 7 alle 23
  const domani = !puoMettere;
  const mezzanotte = new Date(da).setHours(24, 0, 0, 0);
  const giornata = finestraMeteo(
    meteo,
    domani ? new Date(new Date(da).setHours(7, 0, 0, 0)) : da,
    domani ? 16 : Math.max(1, (mezzanotte - da.getTime()) / 36e5)
  );
  const fresco = a.meteo; // il meteo di adesso, se ha meno di 3 ore
  const primaOra = giornata?.ore[0];
  const [primo, ...resto] = lista.slice(0, 5);

  return (
    <section className="consigliami">
      <div className="cons-sinistra">
      <div className="cons-scelte">
        <div className="chips riga-unica" role="group" aria-label="Quando">
          {QUANDO.map(([k, l]) => (
            <button key={k} type="button" className="chip" aria-pressed={!giorno && quando === k} onClick={() => imposta({ quando: k === "oggi" ? null : k, occ: null, sit: null })}>
              {l}
            </button>
          ))}
          {/* gli altri giorni col calendario del telefono, fin dove arriva il meteo */}
          <label className={"chip chip-calendario" + (giorno ? " scelto" : "")}>
            <IconaCalendario />
            {giorno ? giorno.lbl : "Altro giorno"}
            <input
              type="date"
              aria-label="Scegli un altro giorno"
              min={dopo[0].iso}
              max={dopo[dopo.length - 1].iso}
              value={giorno?.iso ?? ""}
              onClick={(e) => (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.()}
              onChange={(e) => {
                const v = e.target.value;
                if (dopo.some((g) => g.iso === v)) imposta({ quando: v, occ: null, sit: null });
              }}
            />
          </label>
        </div>
        <div className="chips riga-unica" role="group" aria-label="Dove vai?">
          {pillole.map((v) => {
            const x = situazioneDi(v)!;
            return (
              <button key={v} type="button" className="chip" aria-pressed={sit.value === v} onClick={() => scegliSit(v)}>
                {x.label}
              </button>
            );
          })}
          <button type="button" className="chip" aria-haspopup="dialog" onClick={() => setDoveVai(true)}>
            Altro…
          </button>
        </div>
      </div>
      {doveVai ? <DoveVai valore={sit.value} scegli={(v) => (scegliSit(v), setDoveVai(false))} chiudi={() => setDoveVai(false)} /> : null}

      <header className="cons-testa">
        <p className="incisa">Consigliami{giorno ? " per " + GIORNI[da.getDay()] : quando === "domani" ? " per domani" : quando === "stasera" ? " per stasera" : ""}</p>
        <h1>
          {maiuscola(GIORNI[da.getDay()])} {da.getDate()} {da.toLocaleDateString("it-IT", { month: "long" })}
        </h1>
        <p className="cons-sotto">
          {domani
            ? `${a.nome}` +
              (giornata ? ` · ${giornata.min}–${giornata.max}° percepiti${giornata.pioggia !== null ? `, pioggia dalle ${giornata.pioggia}` : ""}` : "") +
              (giorno && giornata && giorno.incerto ? " · previsione incerta" : giorno && !giornata ? " · senza meteo, conta il calendario" : "")
            : `${a.momento === "giorno" ? "Di giorno" : "Sera"} · ${a.nome}` +
              (!domani && quando === "oggi" && fresco
                ? ` · ${fresco.temperatura}° ${CIELI[fresco.codice] || ""}`.trimEnd() +
                  (fresco.percepita !== fresco.temperatura ? ` (percepiti ${fresco.percepita}°)` : "")
                : "") +
              (giornata && giornata.ore.length > 1 ? ` · fino a sera ${giornata.min}–${giornata.max}°` : "")}
        </p>
      </header>

      {primo ? (
        <Scelta c={primo} n={numeri.get(primo.p.id) ?? primo.p.id} totale={lista.length} occ={occ} quando={quando} da={da} />
      ) : (
        <p className="testo">Nessun profumo adatto a questa occasione.</p>
      )}

      <div className="strumenti">
        <div>
          <span className="k">Ora</span>
          <span className="v">{`${da.getHours()}:${String(da.getMinutes()).padStart(2, "0")}`}</span>
        </div>
        <div>
          <span className="k">Aria</span>
          <span className="v">{primaOra ? `${primaOra.P} °C` : quando === "oggi" && fresco ? `${fresco.percepita} °C` : "—"}</span>
        </div>
        <div>
          <span className="k">Cielo</span>
          <span className="v">{maiuscola(primaOra ? CIELI[primaOra.c] ?? "—" : quando === "oggi" && fresco ? CIELI[fresco.codice] ?? "—" : "—")}</span>
        </div>
        <div>
          <span className="k">Stagione</span>
          <span className="v">{maiuscola(a.nome)}</span>
        </div>
      </div>


      </div>

      <div className="cons-destra">
      {primo ? (
        <>
          {resto.length ? (
            <section className="sez" aria-labelledby="t-alt">
              <div className="sez-testa">
                <h3 id="t-alt">In alternativa</h3>
                <i className="linea" />
              </div>
              <ol className="alt alt-cons">
                {resto.map((x, i) => (
                  <li key={x.p.id}>
                    <Link className="alt-riga" to={vediIn(x.p)}>
                      <span className="mini">
                        <Boccetta p={x.p} className="" />
                      </span>
                      <span className="alt-testo">
                        <span className="marca">
                          {x.p.brand} · {x.p.conc}
                          {eCampione(x.p) ? " · campione" : ""}
                        </span>
                        <span className="n">{x.p.name}</span>
                        <span className="perche">
                          {x.pro.slice(0, 3).map(maiuscola).join(" · ")}
                          {x.contro.length ? <em> · ma {x.contro[0]}</em> : null}
                        </span>
                      </span>
                      <span className="nr">{ROMANI[i + 1]}.</span>
                    </Link>
                    {puoMettere ? <LoMetto p={x.p} uso={{ occasione: occ, momento: momentoPer(occ, da) }} compatto /> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {libero ? <SenzaFiltri c={libero} occ={occ} da={da} puoMettere={puoMettere} /> : null}
          <Giornata f={primo.f} />
          <MaiIndossati lista={lista} />
        </>
      ) : null}

      <div className="meteo-nota">
        {meteo && conPosto ? (
          <p>
            Meteo di dove sei, ora per ora, da Open-Meteo ·{" "}
            <button type="button" className="collegamento" onClick={scorda}>
              non usarlo più
            </button>
          </p>
        ) : (
          <>
            <button type="button" className="btn-filo" onClick={chiedi} disabled={cercando}>
              {cercando ? "Cerco la posizione…" : "Usa il meteo di dove sei"}
            </button>
            <p>
              Senza meteo conta il calendario. La posizione serve una volta: resta sul telefono, arrotondata a una decina di chilometri.
            </p>
          </>
        )}
      </div>
      </div>
    </section>
  );
}

/** Da Consigliami il profumo si segna con l'occasione scelta e il momento in cui lo porterai (come l'app di oggi). */
const momentoPer = (occ: Occasione, da: Date): "giorno" | "sera" => ((ORA_PER_OCCASIONE[occ] || 9) >= 17 ? "sera" : adesso(da).momento);

function Scelta({ c, n, totale, occ, quando, da }: { c: Candidato; n: number; totale: number; occ: Occasione; quando: Quando | Date; da: Date }) {
  const { p } = c;
  const puoMettere = quando === "oggi" || quando === "stasera";
  const momentoUso = momentoPer(occ, da);
  const { dati, perId } = useDati();
  const { meteo } = useMeteo();
  const osare = dati ? ricettaPer(p, occ, quando, dati.layering, perId, meteo) : null;
  const quale =
    quando instanceof Date
      ? "di " + GIORNI[da.getDay()]
      : quando === "domani"
        ? "di domani"
        : quando === "stasera"
          ? "di stasera"
          : { mattina: "di stamattina", pomeriggio: "di oggi pomeriggio", sera: "di stasera", notte: "di stanotte" }[fasciaDi(da.getHours())];
  // il cielo solo per adesso, e solo se il meteo è fresco (meno di tre ore, come il resto di Consigliami)
  const cielo = quando === "oggi" && meteo && Date.now() - meteo.quando < 3 * 3600e3 ? (CIELI[meteo.codice] ?? "") : "";
  return (
    <article className={"scelta " + p.colore} aria-labelledby="t-scelta">
      <div className="scelta-testa">
        <p className="incisa">
          Il consiglio {quale}
          {cielo ? ` · ${cielo}` : ""}
        </p>
        {eCampione(p) ? <span className="targa">Campione</span> : null}
      </div>
      <Piedistallo key={p.id} p={p} numero={nr(n)} />
      <div className="titolo">
        <p className="marca">{p.brand}</p>
        <h2 className="nome-grande" id="t-scelta">
          {p.name}
        </h2>
        <p className="sotto">
          {concPerEsteso(p.conc)} · {p.famiglia}
          {quando === "domani" ? ` · domani dalle ${da.getHours()}` : quando instanceof Date ? ` · ${GIORNI[da.getDay()]} dalle ${da.getHours()}` : ""}
        </p>
        <p className="cons-conto">
          Il primo consiglio su {totale} {occ === "ufficio" ? "valutati" : "adatti"}
        </p>
      </div>
      {/* subito sotto il nome: si deve vedere all'apertura, senza scorrere */}
      {puoMettere ? (
        <div className="azioni">
          <LoMetto p={p} uso={{ occasione: occ, momento: momentoUso }} />
        </div>
      ) : null}
      <h3 className="perche-titolo">Perché proprio lui</h3>
      <ol className="motivi">
        {c.pro.map((m, i) => (
          <li key={"p" + i}>
            <em>{ROMANI[i] ?? i + 1}.</em>
            <span>{maiuscola(m)}</span>
          </li>
        ))}
        {c.contro.map((m, i) => (
          <li key={"c" + i} className="ma">
            <em>ma</em>
            <span>{maiuscola(m)}</span>
          </li>
        ))}
      </ol>
      {osare && osare.altro ? <Osare r={osare} p={p} occ={occ} momento={momentoUso} puoMettere={puoMettere} /> : null}
      <div className="azioni">
        {/* la regola dell'utente: dal consiglio si arriva alla teca, chiusa e illuminata; aprirla è una scelta */}
        <Link className={"btn-filo" + (puoMettere ? "" : " pieno")} to={vediIn(p)}>
          Trovalo in collezione
        </Link>
      </div>
    </article>
  );
}

/* «Senza filtri» (scelta dell'utente del 30/11): il profumo più di stagione adesso, senza guardare occasione,
   ufficio e giorno/sera; i «ma» dicono che cosa non torna con l'occasione scelta. */
function SenzaFiltri({ c, occ, da, puoMettere }: { c: Candidato; occ: Occasione; da: Date; puoMettere: boolean }) {
  const { p } = c;
  return (
    <section className="sez senza-filtri" aria-labelledby="t-libero">
      <div className="sez-testa">
        <h3 id="t-libero">Senza filtri</h3>
        <i className="linea" />
      </div>
      <p className="senza-filtri-nota">Il più di stagione adesso, senza guardare occasione e giorno o sera.</p>
      <ol className="alt alt-cons">
        <li>
          <Link className="alt-riga" to={vediIn(p)}>
            <span className="mini">
              <Boccetta p={p} className="" />
            </span>
            <span className="alt-testo">
              <span className="marca">
                {p.brand} · {p.conc}
                {eCampione(p) ? " · campione" : ""}
              </span>
              <span className="n">{p.name}</span>
              <span className="perche">
                {c.pro.slice(0, 2).map(maiuscola).join(" · ")}
                {c.contro.length ? <em> · ma {c.contro.join(", ")}</em> : null}
              </span>
            </span>
          </Link>
          {puoMettere ? <LoMetto p={p} uso={{ occasione: occ, momento: momentoPer(occ, da) }} compatto /> : null}
        </li>
      </ol>
    </section>
  );
}

/* Le ore sulla pelle, in fila: al massimo sette tacche, con la curva della temperatura percepita. */
function Giornata({ f }: { f: Finestra | null }) {
  if (!f || f.ore.length < 2) return null;
  const passo = Math.ceil(f.ore.length / 7);
  const tacche = f.ore.filter((_, i) => i % passo === 0);
  const P = tacche.map((o) => o.P),
    alto = Math.max(...P),
    basso = Math.min(...P),
    campo = Math.max(1, alto - basso);
  const x = (i: number) => ((i + 0.5) / tacche.length) * 350;
  const y = (v: number) => 54 - ((v - basso) / campo) * 42;
  return (
    <section className="sez meteo" aria-labelledby="t-met">
      <div className="sez-testa">
        <h3 id="t-met">Sulla pelle</h3>
        <i className="linea" />
        <span className="scala">
          dalle {f.dalle} {f.alle === 0 ? "a mezzanotte" : "alle " + f.alle} · percepiti
        </span>
      </div>
      <svg className="curva" viewBox="0 0 350 64" preserveAspectRatio="none" aria-hidden="true">
        <path className="griglia" d="M0 16H350M0 32H350M0 48H350" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <polyline
          points={tacche.map((o, i) => `${x(i).toFixed(1)},${y(o.P).toFixed(1)}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <path className="adesso-linea" d={`M${x(0).toFixed(1)} 0V64`} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="ore" style={{ gridTemplateColumns: `repeat(${tacche.length}, minmax(0, 1fr))` }}>
        {tacche.map((o, i) => (
          <div
            key={o.t}
            className={"fascia-ora" + (i === 0 ? " adesso" : "") + (piovosa(o) ? " pioggia" : "")}
            aria-label={`ore ${new Date(o.t).getHours()}, ${o.P} gradi percepiti, ${CIELI[o.c] ?? ""}`}
          >
            <span>{new Date(o.t).getHours()}</span>
            <Cielo o={o} />
            <b>{o.P}°</b>
          </div>
        ))}
      </div>
    </section>
  );
}

function Cielo({ o }: { o: OraMeteo }) {
  const c = o.c;
  const nuvola = <path d="M7 14.5h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.8 9 2.8 2.8 0 0 0 7 14.5z" />;
  let segno;
  if (c <= 1) segno = (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
      </>
    );
  else if (c >= 95) segno = (
      <>
        {nuvola}
        <path d="M12.5 16l-2 3h3l-2 3" />
      </>
    );
  else if ((c >= 71 && c <= 77) || c === 85 || c === 86) segno = (
      <>
        {nuvola}
        <path d="M9 18.5h.01M12.5 19.5h.01M16 18.5h.01" strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  else if (piovosa(o)) segno = (
      <>
        {nuvola}
        <path d="M9 17.5l-.8 2M12.5 17.5l-.8 2M16 17.5l-.8 2" />
      </>
    );
  else segno = <path d="M7 17h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.8 11.5 2.8 2.8 0 0 0 7 17z" />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {segno}
    </svg>
  );
}


/* Fuori classifica, in piccolo: tra quelli adatti, i mai indossati. Un promemoria, non un consiglio. */
function MaiIndossati({ lista }: { lista: Candidato[] }) {
  const { diario } = useDiario();
  const cinque = new Set(lista.slice(0, 5).map((x) => x.p.id));
  const mai = lista.filter((x) => !cinque.has(x.p.id) && diario.giorniDa(x.p.id) === null && x.s > 0).slice(0, 4);
  if (!mai.length) return null;
  return (
    <p className="mai-indossati">
      <span className="incisa">Mai indossati, se vuoi riscoprirli</span>
      {mai.map((x, i) => (
        <span key={x.p.id}>
          {i ? " · " : ""}
          <Link className="collegamento" to={vediIn(x.p)}>
            {x.p.name}
          </Link>
        </span>
      ))}
    </p>
  );
}

/* «Se vuoi osare, con…»: la ricetta di layering col primo consiglio, e «Lo faccio» per segnarla oggi
   (di nuovo, la toglie: faiLayering nell'app di oggi). Non cambia la classifica. */
function Osare({ r, p, occ, momento, puoMettere }: { r: NonNullable<ReturnType<typeof ricettaPer>>; p: Profumo; occ: Occasione; momento: "giorno" | "sera"; puoMettere: boolean }) {
  const { diario, ids } = useDiario();
  const { perId } = useDati();
  const avvisa = useAvviso();
  const { sotto, sopra } = r.parti;
  const oggi = oggiISO();
  const l = diario.layeringDel(oggi);
  const fatto = !!(sotto && sopra && l && l.sotto === sotto.id && l.sopra === sopra.id);
  return (
    <div className="osare">
      <Link className="alt-riga" to={`/layering?ricetta=${r.i}`}>
        <Mini p={r.altro} />
        <span className="alt-testo">
          <span className="marca">Se vuoi osare, con</span>
          <span className="n">{r.altro!.name}</span>
          <span className="perche">{r.nome}</span>
        </span>
        <span />
      </Link>
      {puoMettere && sotto && sopra ? (
        <button
          type="button"
          className={"metto-piccolo" + (fatto ? " fatto" : "")}
          aria-pressed={fatto}
          onClick={() => {
            if (fatto) diario.segna(sotto.id, oggi, undefined, ids);
            else {
              const e = diario.segnaLayering(sotto.id, sopra.id, oggi, { occasione: occ, momento }, ids, (id) => perId.get(id)?.name ?? "");
              avvisa(e.ok ? "Layering segnato nel diario di oggi." : e.avviso);
            }
          }}
        >
          {fatto ? "Segnato" : "Lo faccio"}
        </button>
      ) : null}
      <span className="vh">{p.name}</span>
    </div>
  );
}

function IconaCalendario() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="icona-calendario">
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </svg>
  );
}

/** «Dove vai?»: tutte le situazioni, divise come in CheMetto; una scelta cambia subito il consiglio e chiude il foglio. */
function DoveVai({ valore, scegli, chiudi }: { valore: string; scegli: (v: string) => void; chiudi: () => void }) {
  const pannello = useRef<HTMLDivElement>(null);
  useEffect(() => {
    pannello.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && chiudi();
    document.addEventListener("keydown", esc);
    document.documentElement.classList.add("senza-scorrimento");
    return () => {
      document.removeEventListener("keydown", esc);
      document.documentElement.classList.remove("senza-scorrimento");
    };
  }, [chiudi]);
  return (
    <div className="fondale" onClick={(e) => e.target === e.currentTarget && chiudi()}>
      <div className="cassetto dove-vai" role="dialog" aria-modal="true" aria-labelledby="t-dove-vai" tabIndex={-1} ref={pannello}>
        <header className="cassetto-testa">
          <div>
            <p className="incisa">Consigliami</p>
            <h2 id="t-dove-vai">Dove vai?</h2>
          </div>
          <button type="button" className="cf-x" onClick={chiudi} aria-label="Chiudi">
            <IconaX />
          </button>
        </header>
        <div className="cassetto-corpo">
          {GRUPPI.map((g) => (
            <section key={g.value} className="cassetto-gruppo">
              <p className="incisa">{g.label}</p>
              <div className="chips" role="radiogroup" aria-label={g.label}>
                {SITUAZIONI.filter((x) => x.gruppo === g.value).map((x) => (
                  <button key={x.value} type="button" role="radio" aria-checked={x.value === valore} className="chip" aria-pressed={x.value === valore} onClick={() => scegli(x.value)}>
                    {x.label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
