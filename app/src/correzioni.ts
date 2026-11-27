/* «Correggi» (ognuno per sé): le correzioni di un profumo della propria vetrina, e la loro coda senza rete (come le
   aggiunte). Una correzione dice solo cosa cambia: le colonne della scheda toccate, boccetta o campione, ml e note,
   la foto; oppure originale=true («Torna ai dati originali»). Due correzioni dello stesso profumo in coda diventano
   una: il ponte la può ricevere due volte senza danni. */
import { alPonte } from "./aggiunte";
import { rifiutoChiave } from "./ponte";

export interface Correzione {
  originale?: boolean;
  scheda?: Record<string, string>;
  possesso?: { tipo?: "full" | "campione"; ml?: number | null; note?: string };
  foto?: { tipo: string; dati: string } | null;
}
export interface CorrezioneInCoda {
  id: number;
  nome: string;
  dati: Correzione;
  quando: number;
}
export type EsitoCorrezione = { ok: true; corretto: string[] } | { ok: false; inCoda: true } | { ok: false; errore: string };

const CODA = "sillage-app:correzioni-coda";
const ascoltatori = new Set<() => void>();
let istantanea: CorrezioneInCoda[] = leggi();
function leggi(): CorrezioneInCoda[] {
  try {
    const c = JSON.parse(localStorage.getItem(CODA) || "[]");
    return Array.isArray(c) ? c : [];
  } catch {
    return [];
  }
}
function scrivi(c: CorrezioneInCoda[]) {
  istantanea = c;
  try {
    localStorage.setItem(CODA, JSON.stringify(c));
  } catch {
    /* memoria piena: resta finché l'app è aperta */
  }
  ascoltatori.forEach((f) => f());
}
export const codaCorrezioni = {
  leggi: () => istantanea,
  ascolta: (f: () => void) => {
    ascoltatori.add(f);
    return () => ascoltatori.delete(f);
  }
};

/** Una correzione dopo l'altra, dello stesso profumo: «originale» azzera quelle di prima. */
export function unisci(prima: Correzione, dopo: Correzione): Correzione {
  if (dopo.originale) return dopo;
  return {
    ...(prima.originale ? { originale: true } : {}),
    scheda: { ...prima.scheda, ...dopo.scheda },
    possesso: { ...prima.possesso, ...dopo.possesso },
    foto: dopo.foto ?? prima.foto ?? null
  };
}

async function prova(id: number, c: Correzione): Promise<EsitoCorrezione | "coda"> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "coda";
  let r: Record<string, unknown>;
  try {
    r = await alPonte("correggi", { id: String(id), dati: JSON.stringify(c) });
  } catch {
    return "coda";
  }
  if (r.ok) return { ok: true, corretto: (r.corretto as string[]) ?? [] };
  if (rifiutoChiave(r) || /^il ponte ha risposto 5/.test(String(r.errore))) return "coda";
  return { ok: false, errore: String(r.errore || "il ponte non l'ha accettata") };
}

/** Manda una correzione. Senza rete (o se il ponte non ti riconosce ora) resta in coda, unita a quelle già in coda. */
export async function correggi(id: number, nome: string, c: Correzione): Promise<EsitoCorrezione> {
  const gia = istantanea.find((x) => x.id === id);
  const tutta = gia ? unisci(gia.dati, c) : c;
  const r = await prova(id, tutta);
  if (r === "coda") {
    scrivi([...istantanea.filter((x) => x.id !== id), { id, nome, dati: tutta, quando: Date.now() }]);
    return { ok: false, inCoda: true };
  }
  if (gia) scrivi(istantanea.filter((x) => x.id !== id));
  return r;
}

let inViaggio: Promise<{ fatte: number; rifiutate: string[] }> | null = null;
/** Manda quelle che aspettano. Quelle che il ponte rifiuta davvero escono, col motivo. */
export function sincronizzaCorrezioni() {
  inViaggio ??= (async () => {
    let fatte = 0;
    const rifiutate: string[] = [];
    for (const c of [...istantanea]) {
      const r = await prova(c.id, c.dati);
      if (r === "coda") break;
      scrivi(istantanea.filter((x) => x.id !== c.id));
      if (r.ok) fatte++;
      else if ("errore" in r) rifiutate.push(c.nome + ": " + r.errore);
    }
    return { fatte, rifiutate };
  })().finally(() => {
    inViaggio = null;
  });
  return inViaggio;
}
