import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Profumo } from "../tipi";
import { useDati } from "../dati";
import {
  LIVELLI,
  STAGIONI,
  USI,
  accordiConForza,
  adesso,
  concPerEsteso,
  copieDi,
  dataAggiunta,
  eCampione,
  eFinito,
  eNovita,
  oggiISO,
  livelloResiduo,
  migliaia,
  momLbl,
  nr,
  originaleDi,
  piramide,
  rinumera,
  similiA,
  stagLbl,
  valoreUso,
  voto
} from "../profumo";
import { Boccetta, useMenoMovimento, useTitolo } from "../componenti/comuni";
import Foglietto from "../componenti/Foglietto";
import Piedistallo from "../componenti/Piedistallo";
import { entraDaLato, useGesti } from "../componenti/Gesti";
import { ORDINE_DI_PARTENZA, ordina } from "../viste/filtri";
import { useAura } from "../componenti/Aura";
import QuandoConsigliato from "../componenti/QuandoConsigliato";
import OraPerOra, { messoOggi } from "../componenti/OraPerOra";
import { pianiDi } from "../viste/ore";
import { NoteConFamiglia, coloreFam } from "../componenti/Famiglie";
import { coloreAccordo } from "../note";
import { LoMetto, SuDiTe } from "../diario/pezzi";
import { useDiario } from "../diario/uso";
import { useAvviso } from "../componenti/Avvisi";
import { rifiutoChiave, scriviAlPonte } from "../ponte";
import { indiceStrati } from "../viste/calcoli";
import { vediIn } from "../componenti/Tessera";
import { condividiScheda } from "../viste/condividi";
import { IconaAltro, IconaIndietro, IconaMezzo, IconaNo, IconaSi } from "../componenti/Icone";

/* La scheda di un profumo, pagina con indirizzo proprio (#/profumo/24).
   Si arriva dalla teca con la boccetta in volo (View Transition): la stessa foto passa
   dalla mensola al piedistallo. Sotto la vetrina i dati stanno in quattro parti (Profumo, Quando, Simili, Il mio), con
   la parte aperta nell'indirizzo (?parte=quando): «indietro» la ritrova, un altro profumo riparte dalla prima. Le azioni
   sul profumo stanno nel menu «…» in alto a destra. */

type Parte = "profumo" | "quando" | "simili" | "mio";
const PARTI: [Parte, string][] = [
  ["profumo", "Profumo"],
  ["quando", "Quando"],
  ["simili", "Simili"],
  ["mio", "Il mio"]
];

const NOMI_STAGIONE = { inverno: "Inverno", primavera: "Primavera", estate: "Estate", autunno: "Autunno" };

export default function Scheda() {
  const { id } = useParams();
  const { dati, perId, numeri, carica } = useDati();
  const p = perId.get(Number(id));
  useAura(p);
  const n = p ? (numeri.get(p.id) ?? p.id) : 0;
  useTitolo(p ? `${p.name} · Sillage` : "Sillage");

  if (!p) {
    return (
      <section className="segnaposto">
        <Torna id={null} />
        <h1 className="titolo-pagina">{!dati && carica ? "Apro la scheda…" : "Profumo non trovato"}</h1>
        <div className="filo-ottone" />
        {!dati && carica ? null : <p className="testo">In collezione non c'è un profumo con questo numero.</p>}
      </section>
    );
  }
  return <SchedaAperta p={p} n={n} tutti={dati!.profumi} numeri={numeri} />;
}

/** Da dove si è arrivati, scritto nello stato della navigazione dai link dell'app. */
type Provenienza = { volo?: boolean; da?: "collezione" | "scheda" | "consigliami"; entra?: "destra" | "sinistra" } | null;

/** Chiudere la scheda: dalla vetrina si torna indietro, da un link si va alla vetrina sulla teca. */
function useChiudi(id: number | null) {
  const navigate = useNavigate();
  const da = (useLocation().state as Provenienza)?.da;
  const riduci = useMenoMovimento();
  return () => {
    if (da) navigate(-1);
    else navigate(id ? `/collezione?vedi=${id}` : "/collezione", { viewTransition: !riduci });
  };
}

/** In alto a sinistra. Dalla vetrina si torna indietro (filtri e scorrimento ritrovati);
    da un'altra scheda si torna a quella; da un link esterno si va alla vetrina, sulla teca di questo profumo. */
function Torna({ id }: { id: number | null }) {
  const da = (useLocation().state as Provenienza)?.da;
  const chiudi = useChiudi(id);
  return (
    <button type="button" className="torna" onClick={chiudi}>
      <IconaIndietro />
      {da === "scheda" ? "Indietro" : da === "consigliami" ? "Consigliami" : "Collezione"}
    </button>
  );
}

export function Sezione({ titolo, scala, children }: { titolo: string; scala?: string; children: ReactNode }) {
  const idT = "t-" + titolo.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <section className="sez" aria-labelledby={idT}>
      <div className="sez-testa">
        <h3 id={idT}>{titolo}</h3>
        {scala ? <span className="scala">{scala}</span> : null}
      </div>
      {children}
    </section>
  );
}

const larghezza = (v: number) => ({ "--w": Math.max(0, Math.min(100, v)) + "%" }) as CSSProperties;

function SchedaAperta({ p, n, tutti, numeri }: { p: Profumo; n: number; tutti: Profumo[]; numeri: Map<number, number> }) {
  const loc = useLocation();
  const stato = loc.state as Provenienza;
  const volo = !!stato?.volo;
  const navigate = useNavigate();
  const riduci = useMenoMovimento();
  const chiudi = useChiudi(p.id);
  const zona = useRef<HTMLDivElement>(null);
  const mobile = useRef<HTMLElement>(null);
  // i vicini nell'ordine della Collezione (la stessa vetrina, i più nuovi prima)
  const vicini = useMemo(() => {
    const lista = ordina(tutti.filter((q) => eCampione(q) === eCampione(p)), ORDINE_DI_PARTENZA);
    const i = lista.findIndex((q) => q.id === p.id);
    return { prima: i > 0 ? lista[i - 1] : null, dopo: i >= 0 && i < lista.length - 1 ? lista[i + 1] : null };
  }, [tutti, p]);
  const vai = (q: Profumo | null, entra: "destra" | "sinistra") =>
    q ? () => navigate("/profumo/" + q.id, { replace: true, state: { da: stato?.da, entra } }) : undefined;
  useGesti(zona, mobile, { prima: vai(vicini.prima, "sinistra"), dopo: vai(vicini.dopo, "destra"), chiudi }, riduci);
  useLayoutEffect(() => entraDaLato(mobile.current, stato?.entra, riduci), [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const orig = originaleDi(p, tutti);
  const copie = copieDi(p, tutti);
  const simili = similiA(p, tutti);
  const residuo = livelloResiduo(p);
  const campione = eCampione(p);
  const { dati } = useDati();
  const ricette = indiceStrati(dati?.layering ?? []).get(p.id) ?? [];
  const [par, setPar] = useSearchParams();
  const parte = PARTI.find(([k]) => k === par.get("parte"))?.[0] ?? "profumo";
  const apri = (k: Parte) => {
    const n = new URLSearchParams(par);
    if (k === "profumo") n.delete("parte");
    else n.set("parte", k);
    setPar(n, { replace: true, state: loc.state, preventScrollReset: true });
  };
  const vuota = parte === "simili" ? !simili.length && !p.dupe && !copie.length && !ricette.length : parte === "profumo" && !piramide(p).length && !p.accordi.length && !p.desc;
  const [menu, setMenu] = useState(false);
  const { diario } = useDiario();
  const messo = messoOggi(diario.vociDelGiorno(oggiISO()).find((v) => +v.id === p.id));

  return (
    <>
    <article className={"scheda " + p.colore} ref={mobile}>
      <div className="scheda-vetrina" ref={zona}>
        <div className="barra">
          <Torna id={p.id} />
          {/* il numero è inciso sul piedistallo; qui resta un filo che dice che la scheda si tira giù */}
          <i className="maniglia" aria-hidden="true" />
          <button type="button" className="tondo" aria-label="Altre azioni" aria-haspopup="dialog" onClick={() => setMenu(true)}>
            <IconaAltro />
          </button>
        </div>

        <Testata p={p} volo={volo} privato numero={(campione ? "Campione " : "") + nr(n)} />
        <LoMetto p={p} />
      </div>

      <div className="scheda-dati">
        <Artistica p={p} />
        <Parti parte={parte} apri={apri} />
        <div className="parte" role="tabpanel" id="parte" aria-labelledby={"scheda-" + parte}>
          {parte === "profumo" ? (
            <>
            <DatiComuni key={p.id} p={p} parte="profumo" messo={messo} />
            {p.desc ? (
              <Sezione titolo="Racconto">
                <p className="racconto">{rinumera(p.desc, numeri)}</p>
              </Sezione>
            ) : null}
            </>
          ) : null}
          {parte === "quando" ? (
            <>
            <QuandoConsigliato p={p} tutti={tutti} />
            <DatiComuni p={p} parte="quando" />
            </>
          ) : null}
          {parte === "simili" ? (
            <>
            {simili.length ? (
              <Sezione titolo="Somiglia a" scala="affinità">
                <ul className="alt">
                  {simili.map(({ q, v }) => (
                    <RigaAlt
                      key={q.id}
                      q={q}
                      sopra={eCampione(q) ? "Campione · " + q.brand : q.brand}
                      nome={q.name}
                      sotto={q.famiglia}
                      destra={Math.round(v * 100) + "%"}
                    />
                  ))}
                </ul>
              </Sezione>
            ) : null}
            {p.dupe || copie.length ? (
              <Sezione titolo="Parentele">
                <ul className="alt">
                  {p.dupe ? (
                    <RigaAlt
                      q={orig}
                      sopra="Copia di"
                      nome={p.dupe.split(" (")[0]}
                      sotto={
                        (orig ? (eCampione(orig) ? "L'originale è tra i campioni" : "L'originale è in collezione") : "L'originale non è in collezione") +
                        (p.cloneStato ? ` · ${p.cloneStato}` : "")
                      }
                      destra={orig ? nr(numeri.get(orig.id) ?? orig.id) : null}
                    />
                  ) : null}
                  {copie.map((q) => (
                    <RigaAlt
                      key={q.id}
                      q={q}
                      sopra={eCampione(q) ? "Il suo clone, tra i campioni" : "Il suo clone, in collezione"}
                      nome={q.name}
                      sotto={q.brand}
                      destra={nr(numeri.get(q.id) ?? q.id)}
                    />
                  ))}
                </ul>
              </Sezione>
            ) : null}
            <Ricette ric={ricette} />
            </>
          ) : null}
          {parte === "mio" ? (
            <>
            <Sezione titolo={campione ? "Il campione" : "La boccetta"}>
              <dl className="boccetta-dati">
                <div>
                  <dt>Formato</dt>
                  <dd>{p.formatoMl ? `${p.formatoMl} ml` : "Non indicato"}</dd>
                </div>
                <div>
                  <dt>Quanto ne resta</dt>
                  <dd>{residuo ? residuo.l : "Non indicato"}</dd>
                </div>
              </dl>
              <Residuo p={p} />
              {campione ? <PassaABoccetta p={p} /> : null}
            </Sezione>
            {p.notePersonali ? (
              <Sezione titolo="Note personali">
                <p className="citazione">«{p.notePersonali}»</p>
              </Sezione>
            ) : null}
            <SuDiTeSezione p={p} />
            </>
          ) : null}
          {vuota ? <p className="parte-vuota">Qui non c'è ancora niente per questo profumo.</p> : null}
        </div>
      </div>
    </article>
    {menu ? <Azioni p={p} chiudi={() => setMenu(false)} /> : null}
    </>
  );
}

/** Le quattro parti della scheda. Restano in vista scorrendo; cambiando parte da metà pagina si riparte dal suo inizio. */
function Parti({ parte, apri }: { parte: Parte; apri: (k: Parte) => void }) {
  const segno = useRef<HTMLDivElement>(null);
  const [ferma, setFerma] = useState(false);
  useEffect(() => {
    const s = segno.current;
    if (!s) return;
    const o = new IntersectionObserver(([e]) => setFerma(!e.isIntersecting && e.boundingClientRect.top < 0));
    o.observe(s);
    return () => o.disconnect();
  }, []);
  const vai = (k: Parte) => {
    apri(k);
    const y = segno.current?.getBoundingClientRect().top ?? 0;
    if (y < 0) window.scrollTo({ top: window.scrollY + y, behavior: "instant" });
  };
  const freccia = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const k = PARTI[(PARTI.findIndex(([x]) => x === parte) + d + PARTI.length) % PARTI.length][0];
    vai(k);
    document.getElementById("scheda-" + k)?.focus({ preventScroll: true });
  };
  return (
    <>
      <div ref={segno} className="parti-segno" aria-hidden="true" />
      <div className={"parti" + (ferma ? " ferma" : "")} role="tablist" aria-label="Parti della scheda" onKeyDown={freccia}>
        {PARTI.map(([k, l]) => (
          <button key={k} id={"scheda-" + k} type="button" role="tab" aria-selected={k === parte} aria-controls="parte" tabIndex={k === parte ? 0 : -1} onClick={() => vai(k)}>
            {l}
          </button>
        ))}
      </div>
    </>
  );
}

/** Il menu «…»: quello che si può fare con questo profumo. */
function Azioni({ p, chiudi }: { p: Profumo; chiudi: () => void }) {
  const { chi } = useDati();
  return (
    <Foglietto titolo={p.name} chiudi={chiudi}>
      <Link className="voce-menu" to={`/confronta?ids=${p.id}`}>
        Confronta con un altro
      </Link>
      <button
        type="button"
        className="voce-menu"
        onClick={() => {
          chiudi();
          void condividiScheda(p);
        }}
      >
        Condividi
      </button>
      {/* i dati come li vuoi tu, solo nella tua vetrina */}
      {chi?.persona ? (
        <Link className="voce-menu" to={"/correggi/" + p.id}>
          Correggi i dati
        </Link>
      ) : null}
      {p.fragrantica ? (
        <a className="voce-menu" href={p.fragrantica} target="_blank" rel="noopener noreferrer" onClick={chiudi}>
          Apri su Fragrantica
        </a>
      ) : null}
      <TogliDallaVetrina p={p} />
    </Foglietto>
  );
}

/** «Togli dalla vetrina»: il profumo esce dalla propria vetrina (le voci del diario che lo nominano restano). */
function TogliDallaVetrina({ p }: { p: Profumo }) {
  const { chi, riprova } = useDati();
  const avvisa = useAvviso();
  const navigate = useNavigate();
  const [invio, setInvio] = useState(false);
  if (!chi?.persona) return null;
  const togli = async () => {
    if (!window.confirm(`Togli ${p.name} dalla tua vetrina? Le voci del diario restano.`)) return;
    setInvio(true);
    try {
      const { corpo } = await scriviAlPonte({ azione: "possesso", op: "togli", id: String(p.id) });
      if (!corpo || !corpo.ok) throw new Error(String(corpo?.errore || "rifiutato"));
      avvisa(`${p.name} non è più nella tua vetrina`);
      riprova();
      navigate("/collezione", { replace: true });
    } catch (e) {
      const m = String((e as Error).message);
      avvisa(/fetch|network|load failed/i.test(m) ? "Non tolto: riprova con la rete" : "Non tolto: " + m);
    } finally {
      setInvio(false);
    }
  };
  return (
    <button type="button" className="voce-menu togli" disabled={invio} onClick={togli}>
      Togli dalla vetrina
    </button>
  );
}

/** Una riga con la boccetta piccola: porta alla teca di quel profumo nella Collezione (chiusa e illuminata), se c'è. */
function RigaAlt({ q, sopra, nome, sotto, destra }: { q: Profumo | null; sopra: string; nome: string; sotto: string; destra: string | null }) {
  const dentro = (
    <>
      {q ? (
        <span className="mini">
          <Boccetta p={q} className="" />
        </span>
      ) : (
        <span className="mini vuota" aria-hidden="true" />
      )}
      <span className="alt-testo">
        <span className="marca">{sopra}</span>
        <span className="n">{nome}</span>
        <span className="perche">{sotto}</span>
      </span>
      {destra ? <span className="nr">{destra}</span> : <span />}
    </>
  );
  return <li>{q ? <Link className="alt-riga" to={vediIn(q)}>{dentro}</Link> : <div className="alt-riga">{dentro}</div>}</li>;
}

/** «Su di te», solo se il diario ha qualcosa da dire su questo profumo. */
function SuDiTeSezione({ p }: { p: Profumo }) {
  const { diario } = useDiario();
  const qualcosa = diario.voci().some((v) => +v.id === p.id && (v.voto || v.nota || v.occasione));
  return qualcosa ? (
    <Sezione titolo="Su di te">
      <SuDiTe p={p} />
    </Sezione>
  ) : null;
}

/* Quanto ne resta, scelto a mano a occhio: sette tacche, dalla boccetta finita (sinistra) a quella piena (destra),
   come l'indicatore della benzina. Va subito al database (come nell'app di oggi: niente coda);
   se non riesce, torna com'era e lo dice. */
function Residuo({ p }: { p: Profumo }) {
  const { aggiornaProfumo } = useDati();
  const avvisa = useAvviso();
  const [invio, setInvio] = useState(false);
  const r = livelloResiduo(p);
  const campione = eCampione(p);
  const segna = async (v: number) => {
    if (invio || (r && r.v === v)) return;
    const prima = p.residuoPct ?? null;
    aggiornaProfumo(p.id, { residuoPct: v });
    setInvio(true);
    try {
      const { stato, corpo } = await scriviAlPonte({ azione: "residuo", id: String(p.id), valore: String(v) });
      if (rifiutoChiave(corpo)) throw new Error("chiave");
      if (stato >= 400 || !corpo || !corpo.ok) throw new Error(String(corpo?.errore || "rifiutato"));
    } catch (e) {
      aggiornaProfumo(p.id, { residuoPct: prima });
      const m = String((e as Error).message);
      avvisa(
        m === "chiave"
          ? "Non salvato: entra con il tuo account in Altro ▸ Impostazioni"
          : /fetch|network|load failed/i.test(m)
            ? "Non salvato: riprova con la rete"
            : "Non salvato: " + m
      );
    } finally {
      setInvio(false);
    }
  };
  const finito = eFinito(p);
  return (
    <>
      {finito ? (
        <p className="finito-nota">
          {campione ? "Finito" : "Finita"}: è fuori da Consigliami e dai consigli di CheMetto, e gli altri non lo vedono nella tua vetrina. Resta qui e nel diario.
          Tocca un'altra tacca se ce n'è ancora.
        </p>
      ) : null}
      <div className="livello" role="radiogroup" aria-label="Quanto ne resta" aria-busy={invio}>
        {[...LIVELLI].reverse().map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={!!r && r.v === v}
            aria-label={l}
            title={l}
            className={(r && v <= r.v && r.v > 0 ? "pieno" : "") + (r && r.v === v ? " on" : "")}
            onClick={() => segna(v)}
          />
        ))}
      </div>
      <div className="livello-eti" aria-hidden="true">
        <span>Finita</span>
        <span>Mezza</span>
        <span>Piena</span>
      </div>
      <p className="nota-piccola">Tocca una tacca per dire quanto ne resta: si salva subito, serve la rete.</p>
      {!finito ? (
        <button type="button" className="btn-filo scheda-finito" disabled={invio} onClick={() => segna(0)}>
          {campione ? "L'ho finito" : "L'ho finita"}
        </button>
      ) : null}
    </>
  );
}

/* «Ora ce l'ho in boccetta» (scelta dell'utente del 19/12): il campione diventa una boccetta della stessa scheda, con la
   capienza scelta, piena e «aggiunta» oggi (in cima alla Collezione). Il diario resta com'è: è lo stesso profumo.
   Va subito al database come il residuo; senza rete non cambia niente e lo dice. */
const CAPIENZE = [30, 50, 75, 100, 125, 150, 200];
function PassaABoccetta({ p }: { p: Profumo }) {
  const { aggiornaProfumo } = useDati();
  const avvisa = useAvviso();
  const [aperto, setAperto] = useState(false);
  const [ml, setMl] = useState<number | null>(null);
  const [altro, setAltro] = useState("");
  const [invio, setInvio] = useState(false);
  const scelto = ml ?? (Number(altro.replace(",", ".")) || null);
  const valido = !!scelto && scelto > 0 && scelto <= 1000;
  const passa = async () => {
    if (!valido || invio) return;
    setInvio(true);
    try {
      const { stato, corpo } = await scriviAlPonte({ azione: "possesso", op: "boccetta", id: String(p.id), ml: String(scelto) });
      if (rifiutoChiave(corpo)) throw new Error("chiave");
      if (stato >= 400 || !corpo || !corpo.ok) throw new Error(String(corpo?.errore || "rifiutato"));
      aggiornaProfumo(p.id, { tipoPossesso: "full", formatoMl: scelto, residuoPct: 100, aggiunto: oggiISO() });
      avvisa(`${p.name} ora è una boccetta da ${String(scelto).replace(".", ",")} ml`);
      setAperto(false);
    } catch (e) {
      const m = String((e as Error).message);
      avvisa(
        m === "chiave"
          ? "Non salvato: entra con il tuo account in Altro ▸ Impostazioni"
          : /fetch|network|load failed/i.test(m)
            ? "Non salvato: riprova con la rete"
            : "Non salvato: " + m
      );
    } finally {
      setInvio(false);
    }
  };
  if (!aperto)
    return (
      <button type="button" className="btn-filo scheda-finito" onClick={() => setAperto(true)}>
        Ora ce l'ho in boccetta
      </button>
    );
  return (
    <div className="passa-boccetta" aria-busy={invio}>
      <p className="incisa">Che boccetta hai preso?</p>
      <div className="passa-capienze" role="radiogroup" aria-label="Capienza">
        {CAPIENZE.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            role="radio"
            aria-checked={ml === c}
            aria-pressed={ml === c}
            onClick={() => {
              setMl(c);
              setAltro("");
            }}
          >
            {c} ml
          </button>
        ))}
      </div>
      <label className="passa-altro">
        <span>Altra capienza</span>
        <input
          type="text"
          inputMode="decimal"
          placeholder="ml"
          value={altro}
          onChange={(e) => {
            setAltro(e.target.value);
            setMl(null);
          }}
        />
      </label>
      <p className="nota-piccola">Diventa una boccetta piena, tra quelle aggiunte di recente; il diario resta com'è.</p>
      <div className="passa-azioni">
        <button type="button" className="btn-filo" onClick={() => setAperto(false)} disabled={invio}>
          Annulla
        </button>
        <button type="button" className="btn-filo pieno" onClick={passa} disabled={!valido || invio}>
          {invio ? "Un momento…" : "Passa a boccetta"}
        </button>
      </div>
    </div>
  );
}

/** Le ricette di layering in cui entra questo profumo, con il suo ruolo: portano alla ricetta aperta. */
function Ricette({ ric }: { ric: { i: number; nome: string; ruolo: string }[] }) {
  if (!ric.length) return null;
  return (
    <Sezione titolo="Layering" scala={`${ric.length} ${ric.length === 1 ? "ricetta" : "ricette"}`}>
      <ul className="righe-vedi">
        {ric.map((r) => (
          <li key={r.i}>
            <Link className="riga-vedi senza-mini" to={`/layering?ricetta=${r.i}`}>
              <span className="riga-testo">
                <b>{r.nome}</b>
                <small>{r.ruolo === "sotto" ? "qui sta sotto, il più denso" : "qui sta sopra, il più leggero"}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Sezione>
  );
}

/** In cima alla scheda: la boccetta sul piedistallo, marca, nome e le tre misure. `privato`: anche le targhe di chi
    ha il profumo (nuovo, campione); la scheda pubblica (#/p/…) non le mostra. */
export function Testata({ p, volo = false, privato = false, numero }: { p: Profumo; volo?: boolean; privato?: boolean; numero?: string }) {
  const campione = privato && eCampione(p);
  const nuovo = privato && eNovita(p);
  const corretto = privato && !!p.corretto?.length;
  return (
    <>
    <Piedistallo p={p} inVolo={volo} nomeVolo={"boccetta-" + p.id} inMano numero={numero} />

    <div className="titolo">
      <p className="marca">{p.brand}</p>
      <h1 className="nome-grande">{p.name}</h1>
      <p className="sotto">
        {concPerEsteso(p.conc)} · {p.famiglia}
        {p.genere ? ` · ${p.genere}` : ""}
      </p>
      {nuovo || p.dupe || campione || corretto ? (
        <p className="targhe">
          {nuovo ? <span className="targa">Nuovo · dal {dataAggiunta(p)}</span> : null}
          {campione ? <span className="targa">Campione in prova</span> : null}
          {p.dupe ? <span className="targa">Copia di {p.dupe.split(" (")[0]}</span> : null}
          {corretto ? <span className="targa corretto">Corretto da te</span> : null}
        </p>
      ) : null}
    </div>

    <div className="misure">
      <div>
        <span className="k">Voto</span>
        <span className="v">
          {p.rating ? voto(p.rating) : "—"}
          <small> /5</small>
        </span>
        <span className="s">{p.voti ? `${migliaia(p.voti)} voti` : "su Fragrantica"}</span>
      </div>
      <div>
        <span className="k">Durata</span>
        <span className="v">
          {p.longevita ?? "—"}
          <small> ore</small>
        </span>
      </div>
      <div>
        <span className="k">Sillage</span>
        <span className={"v" + (p.sillage ? " parola" : " da-verificare")}>{p.sillage || "da verificare"}</span>
      </div>
    </div>
    </>
  );
}

/** La descrizione artistica, prima dei dati: due righe da recensione, per far venire voglia di metterlo. */
export function Artistica({ p }: { p: Profumo }) {
  return p.artistica ? <p className="artistica">{p.artistica}</p> : null;
}

/** Quando si sente ogni piano della piramide: «Testa subito, Cuore dopo un'ora, Fondo fino a N ore» (le ore sono la durata). */
const quandoSiSente = (livello: string, p: Profumo) =>
  livello === "Testa" ? "subito" : livello === "Cuore" ? "dopo un'ora" : livello === "Fondo" ? (p.longevita ? `fino a ${p.longevita} ore` : "fino alla fine") : null;

/** I dati comuni a tutti, come li dà Fragrantica: ora per ora (la stima; `messo`: quando lo si è messo oggi), piramide e accordi (`parte="profumo"`), stagioni, giorno e sera e uso
    (`parte="quando"`); senza `parte` tutti di fila, come nella scheda pubblica. */
export function DatiComuni({ p, parte, messo }: { p: Profumo; parte?: "profumo" | "quando"; messo?: number | null }) {
  const ora = adesso();
  const pir = piramide(p);
  const acc = accordiConForza(p);
  const conForza = acc.some((a) => a.forza > 0);
  const giorno = p.giornoPct != null && Number.isFinite(+p.giornoPct) ? Math.round(+p.giornoPct) : null;
  return (
    <>
    {parte !== "quando" ? (
    <>
    {pianiDi(p) ? (
      <Sezione titolo="Ora per ora" scala="stima">
        <OraPerOra p={p} messo={messo} />
      </Sezione>
    ) : null}
    {pir.length ? (
      <Sezione titolo="Piramide">
        <dl className="piramide">
          {pir.map((r, i) =>
            r.livello ? (
              <div key={i} className="piano">
                <dt>
                  {r.livello}
                  <small>{quandoSiSente(r.livello, p)}</small>
                </dt>
                <dd>
                  <NoteConFamiglia note={r.note} />
                </dd>
              </div>
            ) : (
              <div key={i} className="piano senza-livello">
                <dd>
                  <NoteConFamiglia note={r.note} />
                </dd>
              </div>
            )
          )}
        </dl>
      </Sezione>
    ) : null}

    {acc.length ? (
      <Sezione titolo="Accordi" scala={conForza ? "forza su 100" : undefined}>
        {conForza ? (
            <ul className="righe accordi">
              {acc.map((a) => (
                <li key={a.nome} style={coloreFam(coloreAccordo(a.nome))}>
                  <span className="n">
                    <i className="gemma-acc" aria-hidden="true" />
                    {a.nome}
                  </span>
                  <span className="traccia" role="img" aria-label={`${a.nome} ${a.forza}`}>
                    <i style={larghezza(a.forza)} />
                  </span>
                  <span className="v">{a.forza || "—"}</span>
                </li>
              ))}
            </ul>
        ) : (
          <p className="semplice accordi-semplici">
            {acc.map((a, i) => (
              <span key={a.nome} style={coloreFam(coloreAccordo(a.nome))}>
                <i className="gemma-acc" aria-hidden="true" />
                {a.nome}
                {i < acc.length - 1 ? " · " : ""}
              </span>
            ))}
          </p>
        )}
      </Sezione>
    ) : null}

    </>
    ) : null}

    {parte !== "profumo" ? (
    <>
    <Sezione titolo="Stagioni" scala={p.stagioni ? "% dei voti" : undefined}>
      {p.stagioni ? (
        <Fiale stagioni={p.stagioni} attuale={ora.nome} />
      ) : (
        <p className="semplice">{stagLbl(p.stagione)}</p>
      )}
    </Sezione>

    <Sezione titolo="Giorno e sera">
      {giorno != null ? (
        <>
          <div className="asta" role="img" aria-label={`Giorno ${giorno} per cento, sera ${100 - giorno} per cento`}>
            <i style={{ width: giorno + "%" }} />
            <i style={{ width: 100 - giorno + "%" }} />
          </div>
          <div className="asta-leg">
            <span>Giorno {giorno}%</span>
            <span>Sera {100 - giorno}%</span>
          </div>
        </>
      ) : (
        <p className="semplice">{momLbl(p.momento)}</p>
      )}
    </Sezione>

    <Sezione titolo="Uso">
      <ul className="usi">
        {USI.map(({ campo, etichetta }) => {
          const v = valoreUso(p[campo] as never);
          return (
            <li key={campo} className={v}>
              {v === "si" ? <IconaSi /> : v === "misura" ? <IconaMezzo /> : <IconaNo />}
              {etichetta}
              {v === "misura" ? <span className="con-misura">con misura</span> : null}
              {v === "no" ? <span className="vh">: no</span> : null}
            </li>
          );
        })}
      </ul>
    </Sezione>
    </>
    ) : null}
    </>
  );
}

/** Le stagioni come fiale: il liquido sale con la percentuale dei voti (la più votata quasi piena); la stagione di ora
    in ottone. */
function Fiale({ stagioni, attuale }: { stagioni: NonNullable<Profumo["stagioni"]>; attuale: string }) {
  const v = STAGIONI.map((s) => Math.round(Number(stagioni[s]) || 0));
  const max = Math.max(1, ...v);
  return (
    <ul className="fiale">
      {STAGIONI.map((s, i) => (
        <li key={s} className={s === attuale ? "attuale" : undefined}>
          <span className="fiala" role="img" aria-label={`${NOMI_STAGIONE[s]} ${v[i]} per cento${s === attuale ? ", stagione attuale" : ""}`}>
            <i style={{ height: 10 + (v[i] / max) * 74 + "%" }} />
          </span>
          <span className="v">{v[i]}%</span>
          <span className="n">
            {NOMI_STAGIONE[s]}
            {s === attuale ? <em>ora</em> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
