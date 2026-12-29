import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Profumo } from "../tipi";
import { oggiISO } from "../profumo";
import { famigliaNota } from "../note";
import { coloreFam } from "./Famiglie";
import { dopoQuanto, fasce, pianiDi, siSente, type Piano } from "../viste/ore";

/* «Ora per ora», nella scheda sopra la piramide: una fascia lunga quanto dura il profumo, coi colori delle famiglie
   delle note, e un cursore che dice che cosa si sente a quell'ora. È una stima (viste/ore.ts) e lo dice.
   L'ora di partenza: quella di «Lo metto oggi» se oggi è segnato (`messo`), se no adesso; si può cambiare, e non si
   ricorda (nessuna memoria di stato tra un'apertura e l'altra). */

const ORA = 3600e3;
const oraDi = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const QUARTO = 0.25;

export default function OraPerOra({ p, messo = null }: { p: Profumo; messo?: number | null }) {
  const piani = useMemo(() => pianiDi(p), [p]);
  const durata = Number(p.longevita) || 0;
  const strisce = useMemo(() => (piani ? fasce(piani, durata) : []), [piani, durata]);
  const [apertura] = useState(() => Date.now());
  const [scelta, setScelta] = useState<number | null>(null);
  const [mosso, setMosso] = useState<number | null>(null);
  const banda = useRef<HTMLDivElement>(null);
  if (!piani) return null;

  const inizio = scelta ?? messo ?? apertura;
  const limita = (t: number) => Math.max(0, Math.min(durata, Math.round(t / QUARTO) * QUARTO));
  const adesso = messo != null && scelta == null ? limita((apertura - messo) / ORA) : 0;
  const t = mosso ?? adesso;
  const s = siSente(piani, t, durata);

  const segui = (e: PointerEvent<HTMLDivElement>) => {
    const r = banda.current!.getBoundingClientRect();
    setMosso(limita(((e.clientX - r.left) / r.width) * durata));
  };
  const tasti = (e: KeyboardEvent) => {
    const d = { ArrowRight: QUARTO, ArrowUp: QUARTO, ArrowLeft: -QUARTO, ArrowDown: -QUARTO, PageUp: 1, PageDown: -1, Home: -durata, End: durata }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    setMosso(limita(t + d));
  };

  // le ore piene dell'orologio sotto la fascia, una ogni due; quelle attaccate ai bordi si saltano
  const ore: { t: number; h: number }[] = [];
  const prima = new Date(inizio);
  prima.setMinutes(0, 0, 0);
  for (let ms = prima.getTime(); ms <= inizio + durata * ORA; ms += ORA) {
    const q = (ms - inizio) / ORA / durata,
      h = new Date(ms).getHours();
    if (q > 0.03 && q < 0.97 && (durata < 5 || h % 2 === 0)) ore.push({ t: q, h });
  }

  return (
    <div className="ore-lastra">
      <label className="ore-inizio">
        {messo != null && scelta == null ? "Messo alle" : "Se lo metti alle"}
        <input
          type="time"
          value={oraDi(inizio)}
          onChange={(e) => {
            const [h, m] = e.target.value.split(":").map(Number);
            const d = new Date(apertura);
            if (e.target.value) d.setHours(h, m, 0, 0);
            setScelta(e.target.value ? d.getTime() : null);
            setMosso(null);
          }}
        />
      </label>
      <div
        ref={banda}
        className="ore-banda"
        role="slider"
        tabIndex={0}
        aria-label="Che cosa senti, ora per ora"
        aria-valuemin={0}
        aria-valuemax={durata}
        aria-valuenow={t}
        aria-valuetext={`Ore ${oraDi(inizio + t * ORA)}, ${dopoQuanto(t)}: ${s.piu.note.join(", ")}`}
        onKeyDown={tasti}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          segui(e);
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && segui(e)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {strisce.map((f, i) => (
            <path key={i} d={f.d} style={coloreFam(f.famiglia)} />
          ))}
        </svg>
        <i className="ore-cursore" style={{ left: (t / durata) * 100 + "%" }} />
      </div>
      <div className="ore-tacche" aria-hidden="true">
        {ore.map((o) => (
          <span key={o.h} style={{ left: o.t * 100 + "%" }}>
            {o.h}
          </span>
        ))}
      </div>
      <p className="ore-quando">
        Ore {oraDi(inizio + t * ORA)}
        <small>{dopoQuanto(t)}</small>
      </p>
      <p className="ore-senti">
        {s.svanisce ? "È quasi svanito. Ultime tracce di " : "Senti soprattutto "}
        <Note piano={s.piu} />.
        {s.altro && !s.svanisce ? (
          <span className="ore-altro">
            {s.altro.arriva ? "In arrivo: " : "In dissolvenza: "}
            <Note piano={s.altro} />.
          </span>
        ) : null}
      </p>
      <p className="nota-piccola">Le note e la durata sono quelle di Fragrantica; il momento in cui cambiano è una stima.</p>
    </div>
  );
}

/** Le prime tre note di un piano, ognuna col puntino del colore che ha nella fascia. */
function Note({ piano }: { piano: Piano }) {
  const n = piano.note.slice(0, 3);
  return (
    <>
      {n.map((x, i) => (
        <span key={x}>
          {i ? (i === n.length - 1 ? " e " : ", ") : ""}
          <span className="ore-nota" style={coloreFam(famigliaNota(x))}>
            {/* il puntino non va a capo da solo: resta attaccato alla prima parola */}
            <b>{x.split(" ")[0]}</b>
            {x.slice(x.split(" ")[0].length)}
          </span>
        </span>
      ))}
    </>
  );
}

/** Quando è stato messo oggi, dall'identità della voce del diario (l'ora in cui la si è segnata), o null. */
export function messoOggi(voce: { t: string } | undefined): number | null {
  const ms = Number(String(voce?.t ?? "").slice(0, 13));
  return ms && ms <= Date.now() && oggiISO(new Date(ms)) === oggiISO() ? ms : null;
}
