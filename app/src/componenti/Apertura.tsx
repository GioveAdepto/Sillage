import { useEffect, useRef, useState, type Ref } from "react";
import { useDati } from "../dati";
import { useMenoMovimento } from "./comuni";
import { schiarisci } from "./Brina";

/* Il vetro si schiarisce: all'avvio una lastra di vetro smerigliato, con la S di Sillage incisa, copre lo schermo.
   Quando la collezione è pronta il velo si alza (sotto si intravede Consigliami, sfocato), un riflesso attraversa la
   lastra e il vetro si schiarisce dal centro con un bordo irregolare (Brina.ts). Sull'iPhone la schermata d'avvio
   dell'app è la stessa lastra (public/img/avvio, strumenti/schermate-avvio.mjs), così il passaggio non si vede.
   Mai meno di mezzo secondo, mai più di due e mezzo anche se i dati tardano. Una volta sola per apertura
   dell'app; con «meno movimento» non c'è. */
const avvioPagina = performance.now();
let giaAperta = false;
/** L'ingresso (chi non è entrato) ha già la sua lastra: quando si schiarisce lui, questa non si ripete. */
export function segnaAperta() {
  giaAperta = true;
}

/** La lastra: velo, riflesso, marchio inciso e velo d'acqua sul bordo. La usa anche l'ingresso. */
export function Lastra({ marchio = true, lastra, orlo }: { marchio?: boolean; lastra: Ref<HTMLDivElement>; orlo: Ref<HTMLDivElement> }) {
  return (
    <>
      <div className="brina-lastra" ref={lastra}>
        <i className="brina-velo" />
        <i className="brina-lampo" />
        {marchio ? (
          <div className="brina-marchio">
            <span className="apertura-s">S</span>
            <span className="apertura-nome">Sillage</span>
            <span className="apertura-sotto">Collezione privata</span>
          </div>
        ) : null}
      </div>
      <div className="brina-orlo" ref={orlo} />
    </>
  );
}

export default function Apertura() {
  const { dati } = useDati();
  const riduci = useMenoMovimento();
  const [stato, setStato] = useState<"chiusa" | "apri" | "via">(giaAperta || riduci ? "via" : "chiusa");
  const pronta = !!dati;
  const lastra = useRef<HTMLDivElement>(null);
  const orlo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stato !== "chiusa") return;
    const apri = () => {
      giaAperta = true;
      setStato("apri");
    };
    const massimo = setTimeout(apri, Math.max(0, 2500 - (performance.now() - avvioPagina)));
    const minimo = pronta ? setTimeout(apri, Math.max(0, 520 - (performance.now() - avvioPagina))) : undefined;
    return () => {
      clearTimeout(massimo);
      clearTimeout(minimo);
    };
  }, [pronta, stato]);
  useEffect(() => {
    if (stato !== "apri") return;
    // il velo si alza e il riflesso passa (CSS), poi il vetro si schiarisce
    let ferma = () => {};
    const t = setTimeout(() => {
      if (lastra.current) ferma = schiarisci(lastra.current, orlo.current, { fine: () => setStato("via") });
      else setStato("via");
    }, 380);
    return () => {
      clearTimeout(t);
      ferma();
    };
  }, [stato]);

  if (stato === "via") return null;
  return (
    <div className={"brina apertura" + (stato === "apri" ? " apri" : "")} aria-hidden="true">
      <Lastra lastra={lastra} orlo={orlo} />
    </div>
  );
}
