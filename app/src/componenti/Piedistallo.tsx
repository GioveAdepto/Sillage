import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Profumo } from "../tipi";
import { immagineAssoluta } from "../profumo";
import { Boccetta, useMenoMovimento } from "./comuni";
import { IconaX } from "./Icone";
import Vapore from "./Vapore";
import { rgbDi } from "./Aura";
import { chiediGiroscopio, useRiflesso } from "./Riflesso";

/** La scena: binario di luce, faretto, fascio, il vapore ai lati, il piedistallo di vetro col numero di catalogo
    inciso, la boccetta e la sua ombra (Boutique di vetro, DESIGN.md).
    `inVolo`: la boccetta è appena arrivata con una View Transition e non ricade dall'alto.
    `inMano` (la scheda): all'arrivo un riflesso attraversa il vetro una volta; toccandola la si guarda da vicino.
    La boccetta resta ferma: si muovono solo il riflesso e il bordo verso il faretto (giroscopio o mouse). */
export default function Piedistallo({
  p,
  inVolo = false,
  nomeVolo,
  inMano = false,
  numero,
  spinta = 0
}: {
  p: Profumo;
  inVolo?: boolean;
  nomeVolo?: string;
  inMano?: boolean;
  /** il numero di catalogo da incidere sul piedistallo («Nº 024») */
  numero?: string;
  /** cambia a ogni «Lo metto oggi»: il vapore si addensa un attimo */
  spinta?: number;
}) {
  const [esame, setEsame] = useState(false);
  const riduci = useMenoMovimento();
  const scena = useRef<HTMLDivElement>(null);
  useRiflesso(scena, !riduci);
  const colore = useMemo(() => rgbDi(p), [p]);
  const maschera = { "--maschera": `url("${immagineAssoluta(p)}")` } as CSSProperties;
  const boccetta = (
    <>
      <Boccetta p={p} pigra={false} nomeVolo={nomeVolo} />
      {riduci ? null : (
        <>
          <span className="riflesso vivo" style={maschera} aria-hidden="true" />
          <span className="riflesso orlo" style={maschera} aria-hidden="true" />
        </>
      )}
      {inMano && !riduci ? <span className="riflesso passa" style={maschera} aria-hidden="true" /> : null}
    </>
  );
  return (
    <div
      ref={scena}
      className={"scena" + (inVolo ? " in-volo" : "") + (inMano ? " in-mano" : "")}
      onPointerDown={chiediGiroscopio}
    >
      <span className="alone" />
      <span className="fascio" />
      <Vapore colore={colore} spinta={spinta} />
      <span className="binario" />
      <span className="faretto" />
      <span className="pavimento" />
      <div className="posa">
        <div className="piedistallo">{numero ? <span className="inciso">{numero}</span> : null}</div>
        <span className="ombra" />
        <div className="sopra">
          {inMano ? (
            <button type="button" className="vetro tasto-esame" onClick={() => setEsame(true)} aria-label={`Guarda da vicino ${p.name}`}>
              {boccetta}
            </button>
          ) : (
            <span className="vetro">{boccetta}</span>
          )}
        </div>
      </div>
      {/* fuori dalla scena, sopra tutta la pagina: la scena ha un suo livello e taglierebbe il riquadro */}
      {esame ? createPortal(<Esame p={p} chiudi={() => setEsame(false)} />, document.body) : null}
    </div>
  );
}

/** La boccetta da vicino: in grande, sotto il faretto. Si chiude toccando o con Esc. */
function Esame({ p, chiudi }: { p: Profumo; chiudi: () => void }) {
  const rif = useRef<HTMLDivElement>(null);
  useEffect(() => {
    rif.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && chiudi();
    document.addEventListener("keydown", esc);
    document.documentElement.classList.add("senza-scorrimento");
    return () => {
      document.removeEventListener("keydown", esc);
      document.documentElement.classList.remove("senza-scorrimento");
    };
  }, [chiudi]);
  return (
    <div className="esame" role="dialog" aria-modal="true" aria-label={`${p.brand} ${p.name}, da vicino`} tabIndex={-1} ref={rif} onClick={chiudi}>
      <span className="esame-luce" aria-hidden="true" />
      <div className="esame-vetro">
        <Boccetta p={p} className="esame-img" pigra={false} />
      </div>
      <span className="esame-ombra" aria-hidden="true" />
      <p className="esame-nome">
        <span className="marca">{p.brand}</span>
        {p.name}
      </p>
      <button type="button" className="cf-x esame-chiudi" onClick={chiudi} aria-label="Chiudi">
        <IconaX />
      </button>
    </div>
  );
}
