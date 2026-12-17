import { Link, useNavigate, useParams } from "react-router";
import { useState } from "react";
import { useDati } from "../dati";
import { immagine } from "../profumo";
import type { Profumo } from "../tipi";
import { useTitolo } from "../componenti/comuni";
import { useAvviso } from "../componenti/Avvisi";
import { correggi, type Correzione } from "../correzioni";
import { colonneCambiate, dubbi, moduloDa, riquadroCorretto, type Modulo } from "../cartolina/proposte";
import { Blocco, CampiDati, IconaInfo, Indietro, Piramide, Possesso, SceltaFoto, type Foto } from "./Aggiungi";

/* La scheda ▸ «Correggi» (ognuno per sé). Lo stesso modulo di «Aggiungi profumo», già compilato con i dati che si
   vedono, più boccetta o campione, ml, note e foto. Quello che si cambia vale solo nella propria vetrina (Consigliami,
   Numeri, i consigli in CheMetto): gli altri e la scheda pubblica restano con i dati originali. Al ponte va solo quello
   che è cambiato. Senza rete la correzione aspetta in coda, come il diario. */

export default function Correggi() {
  const { id = "" } = useParams();
  const { perId, chi } = useDati();
  const p = perId.get(Number(id));
  useTitolo((p ? "Correggi " + p.name : "Correggi") + " · Sillage");
  if (!chi?.persona)
    return (
      <section className="aggiungi">
        <p className="incisa">Correggi</p>
        <p className="testo">Per correggere un profumo entra con il tuo account.</p>
      </section>
    );
  if (!p)
    return (
      <section className="aggiungi">
        <p className="incisa">Correggi</p>
        <p className="testo">Questo profumo non è nella tua vetrina.</p>
        <Link className="btn-filo largo" to="/collezione">
          Alla collezione
        </Link>
      </section>
    );
  return <ModuloCorreggi p={p} key={p.id} />;
}

type Pos = { tipo: "full" | "campione"; ml: string; note: string };
const posDi = (p: Profumo): Pos => ({
  tipo: p.tipoPossesso === "campione" ? "campione" : "full",
  ml: p.formatoMl ? String(p.formatoMl).replace(".", ",") : "",
  note: p.notePersonali ?? ""
});

function ModuloCorreggi({ p }: { p: Profumo }) {
  const { dati, riprova } = useDati();
  const avvisa = useAvviso();
  const vai = useNavigate();
  // i valori di partenza restano fermi anche se i dati si rileggono mentre si corregge
  const [inizio] = useState(() => ({ m: moduloDa(p), pos: posDi(p) }));
  const [m, setM] = useState<Modulo>(inizio.m);
  const [pos, setPos] = useState<Pos>(inizio.pos);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [invio, setInvio] = useState(false);
  const [esito, setEsito] = useState<"" | "coda" | string>("");
  const cambia = (c: Partial<Modulo>) => setM((x) => ({ ...x, ...c }));

  const colonne = colonneCambiate(inizio.m, m);
  const possesso: NonNullable<Correzione["possesso"]> = {};
  if (pos.tipo !== inizio.pos.tipo) possesso.tipo = pos.tipo;
  if (pos.ml !== inizio.pos.ml) possesso.ml = Number(pos.ml.replace(",", ".")) || null;
  if (pos.note !== inizio.pos.note) possesso.note = pos.note;
  const qualcosa = Object.keys(colonne).length || Object.keys(possesso).length || foto;
  const pronto = m.nome.trim() && m.marchio.trim();

  async function manda(c: Correzione, fatto: string) {
    setInvio(true);
    const r = await correggi(p.id, p.name, c);
    setInvio(false);
    if (r.ok) {
      avvisa(fatto);
      riprova();
      vai("/profumo/" + p.id, { replace: true });
    } else setEsito("inCoda" in r ? "coda" : r.errore);
  }
  const salva = () =>
    manda(
      {
        ...(Object.keys(colonne).length ? { scheda: colonne } : {}),
        ...(Object.keys(possesso).length ? { possesso } : {}),
        ...(foto ? { foto: { tipo: foto.tipo, dati: foto.dati } } : {})
      },
      p.name + ": correzioni salvate"
    );
  const originale = () => {
    if (!window.confirm(`Torni ai dati originali di ${p.name}? Le tue correzioni e la tua foto si tolgono; boccetta, ml e note restano.`)) return;
    void manda({ originale: true }, p.name + ": di nuovo i dati originali");
  };

  if (esito)
    return (
      <section className="aggiungi">
        <p className="incisa">Correggi</p>
        {esito === "coda" ? (
          <>
            <h1 className="ag-titolo">In attesa di rete</h1>
            <p className="testo">
              La correzione di <b>{p.name}</b> è salvata su questo telefono: arriva appena torna la rete, da sola.
            </p>
          </>
        ) : (
          <>
            <h1 className="ag-titolo">Non è passata</h1>
            <p className="testo">Il database ha risposto: {esito}</p>
          </>
        )}
        <Link className="btn-filo largo" to={"/profumo/" + p.id}>
          Torna alla scheda
        </Link>
      </section>
    );

  return (
    <section className="aggiungi correggi">
      <Indietro a={() => vai("/profumo/" + p.id)}>{p.name}</Indietro>
      <h1 className="ag-titolo">Correggi</h1>
      <p className="ag-avviso">
        <IconaInfo />
        <span>
          Quello che cambi vale <b>solo per te</b>: Consigliami, Numeri e i tuoi consigli in CheMetto usano i tuoi dati. Gli altri vedono quelli
          originali.
        </span>
      </p>
      {p.corretto?.length ? (
        <div className="ag-gia-corretto">
          <span className="targa corretto">Corretto da te</span>
          <button type="button" className="link-piano" disabled={invio} onClick={originale}>
            Torna ai dati originali
          </button>
        </div>
      ) : null}

      <CampiDati m={m} cambia={cambia} d={dubbi(m)} nomeDubbio={!m.nome.trim() ? "Serve il nome." : ""} corretto={p.corretto} />

      <Blocco titolo="La foto" corretto={riquadroCorretto(p.corretto, "foto")}>
        <SceltaFoto foto={foto} fotoCartolina={null} setFoto={setFoto} nome={m.nome} attuale={immagine(p)} />
      </Blocco>

      <Piramide m={m} cambia={cambia} noti={[...new Set((dati?.profumi ?? []).flatMap((x) => x.noteElenco ?? []))]} corretto={riquadroCorretto(p.corretto, "piramide")} />

      <Possesso v={pos} cambia={setPos} />

      <button className="btn-filo pieno largo" type="button" disabled={invio || !qualcosa || !pronto} onClick={() => void salva()}>
        {invio ? "Salvo…" : "Salva le correzioni"}
      </button>
      {!qualcosa ? <p className="nota-piccola centro">Non hai ancora cambiato niente.</p> : !pronto ? <p className="nota-piccola centro">Servono nome e marchio.</p> : null}
    </section>
  );
}
