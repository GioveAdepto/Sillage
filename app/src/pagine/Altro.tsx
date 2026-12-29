import { Link } from "react-router";
import { useEffect } from "react";
import { IconaAvanti } from "../componenti/Icone";
import { IN_ARRIVO, OrigineDati } from "./Segnaposto";

/* Altro: l'indice delle pagine che non stanno nella barra in basso, in tre gruppi per quello che ci si va a fare. */
const GRUPPI: [string, string[]][] = [
  ["Usa la collezione", ["guida", "layering", "confronta"]],
  ["Falla crescere", ["aggiungi", "acquisti"]],
  ["Tu e gli altri", ["vetrine", "impostazioni"]]
];

export default function Altro() {
  useEffect(() => {
    document.title = "Altro · Sillage";
  }, []);
  return (
    <section className="indice">
      <h1 className="titolo-pagina">Altro</h1>
      {GRUPPI.map(([titolo, voci]) => (
        <section key={titolo} className="indice-gruppo">
          <h2>{titolo}</h2>
          <ul className="indice-voci">
            {voci.map((v) => {
              const p = IN_ARRIVO.find((x) => x.percorso === v)!;
              return (
                <li key={v}>
                  <Link to={"/" + v} state={{ da: "altro" }} className="indice-voce">
                    <span className="indice-testo">
                      <b>{p.titolo}</b>
                      <span>{p.breve}</span>
                    </span>
                    <IconaAvanti className="indice-freccia" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <OrigineDati />
    </section>
  );
}
