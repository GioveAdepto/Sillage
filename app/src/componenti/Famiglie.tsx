import type { CSSProperties, ReactNode } from "react";
import { famigliaNota, type ColoreAccordo, type Famiglia } from "../note";

/* Le icone delle dodici famiglie di note, disegnate a filo (24×24, tratto 1,35) come quelle della barra in basso,
   e il medaglione d'avorio che le porta nella piramide. Il colore viene da --fam-<famiglia> (token.css). */

const ICONE: Record<Famiglia, ReactNode> = {
  // mezza fetta d'agrume
  agrumi: (
    <>
      <path d="M3 12h18a9 9 0 0 1-18 0z" />
      <path d="M5.6 12a6.4 6.4 0 0 0 12.8 0" />
      <path d="M12 12v6.4M12 12l-4.5 4.5M12 12l4.5 4.5" />
    </>
  ),
  // cinque petali tondi
  fiori: (
    <>
      <circle cx="12" cy="7.2" r="3" />
      <circle cx="16.6" cy="10.5" r="3" />
      <circle cx="14.8" cy="15.9" r="3" />
      <circle cx="9.2" cy="15.9" r="3" />
      <circle cx="7.4" cy="10.5" r="3" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  // gli anelli di un tronco
  legni: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12.4" cy="12.3" r="5.4" />
      <circle cx="12.7" cy="12.5" r="2.3" />
      <path d="M12 3.5v3.3" />
    </>
  ),
  // anice stellato: sei baccelli a punta
  spezie: (
    <>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d="M12 12c-1.3-2.4-1.3-5.6 0-8.3 1.3 2.7 1.3 5.9 0 8.3z" transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  // un rametto con due coppie di foglie
  erbe: (
    <>
      <path d="M12 21V4" />
      <path d="M12 9C9 9 7 7 7 5c3 0 5 2 5 4zM12 9c3 0 5-2 5-4-3 0-5 2-5 4zM12 15c-3 0-5-2-5-4 3 0 5 2 5 4zM12 15c3 0 5-2 5-4-3 0-5 2-5 4z" />
    </>
  ),
  // tre onde
  mare: <path d="M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 13.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />,
  // una mela col picciolo e la foglia
  frutti: (
    <>
      <path d="M12 8c-2-1.5-7-1-7 5s4 8.8 7 7c3 1.8 7-1 7-7s-5-6.5-7-5z" />
      <path d="M12 8c0-2 .8-3.6 2.3-4.5" />
      <path d="M13.2 5.6c1.6-1.5 3.6-1.5 4.6-.6-1.5 1.5-3.6 1.6-4.6.6z" />
    </>
  ),
  // una goccia di resina
  ambra: (
    <>
      <path d="M12 3c3.6 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.4-6 6-11z" />
      <path d="M9.3 14.3a2.7 2.7 0 0 0 2.2 2.5" />
    </>
  ),
  // una fava (tonka, caffè, cacao)
  golosi: (
    <>
      <path d="M6.6 18.4c-3-3-2-9.3 3.2-12.5s10.4-1.2 9.4 4.1-9.6 11.4-12.6 8.4z" />
      <path d="M8.2 17c3.2-2.2 6.4-6.2 7.6-10.6" />
    </>
  ),
  // una nuvola morbida
  muschi: <path d="M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1.2A4.6 4.6 0 0 1 17 18z" />,
  // due fili di fumo
  fumo: <path d="M9 21c-2-3 2-5 0-8s2-5 0-9M14.5 21c-2-3 2-5 0-8s2-5 0-9" />,
  // un cristallo
  minerali: (
    <>
      <path d="M12 3l7.5 5v8L12 21l-7.5-5V8z" />
      <path d="M4.5 8L12 12.5 19.5 8M12 12.5V21" />
    </>
  )
};

export function IconaFamiglia({ famiglia }: { famiglia: Famiglia }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONE[famiglia]}
    </svg>
  );
}

/** Il colore di una famiglia o di un accordo, come variabile --c per il CSS. */
export const coloreFam = (f: ColoreAccordo | null): CSSProperties | undefined =>
  f ? ({ "--c": `var(--fam-${f})` } as CSSProperties) : undefined;

/** Il medaglione d'avorio con l'icona della famiglia; senza famiglia una losanga d'ottone. */
export function Medaglione({ famiglia }: { famiglia: Famiglia | null }) {
  return (
    <span className={"med" + (famiglia ? "" : " senza")} style={coloreFam(famiglia)} aria-hidden="true">
      {famiglia ? <IconaFamiglia famiglia={famiglia} /> : <i />}
    </span>
  );
}

/** Le note di un piano della piramide («rum, limone, fiore d'arancio»), ciascuna col suo medaglione. */
export function NoteConFamiglia({ note }: { note: string }) {
  const elenco = note
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
  return (
    <span className="gettoni">
      {elenco.map((n, i) => (
        <span key={i} className="gettone">
          <Medaglione famiglia={famigliaNota(n)} />
          <span>
            {n}
            {i < elenco.length - 1 ? <span className="vh">,</span> : null}
          </span>
        </span>
      ))}
    </span>
  );
}
