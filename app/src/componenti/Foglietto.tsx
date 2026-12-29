import { useEffect, useRef, type ReactNode } from "react";
import { IconaX } from "./Icone";

/* Un foglio che sale dal basso con un titolo e la ×: il menu «…» della scheda. Si chiude toccando fuori o con Esc, e il
   fuoco torna dov'era. */
export default function Foglietto({ titolo, chiudi, children }: { titolo: string; chiudi: () => void; children: ReactNode }) {
  const pannello = useRef<HTMLDivElement>(null);
  const fine = useRef(chiudi);
  fine.current = chiudi;
  useEffect(() => {
    const prima = document.activeElement as HTMLElement | null;
    pannello.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fine.current();
    document.addEventListener("keydown", esc);
    document.documentElement.classList.add("senza-scorrimento");
    return () => {
      document.removeEventListener("keydown", esc);
      document.documentElement.classList.remove("senza-scorrimento");
      prima?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <div className="fondale" onClick={(e) => e.target === e.currentTarget && chiudi()}>
      <div className="cassetto foglietto" role="dialog" aria-modal="true" aria-labelledby="t-foglietto" tabIndex={-1} ref={pannello}>
        <header className="cassetto-testa">
          <h2 id="t-foglietto">{titolo}</h2>
          <button type="button" className="cf-x" onClick={chiudi} aria-label="Chiudi">
            <IconaX />
          </button>
        </header>
        <div className="cassetto-corpo">{children}</div>
      </div>
    </div>
  );
}
