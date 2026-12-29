import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { IconaIndietro } from "./Icone";

/* In cima alle pagine che stanno sotto «Altro». Chi arriva dal menu (o da un link esterno) torna ad Altro; chi arriva da
   un'altra pagina dell'app (la ricetta dalla scheda, Confronta dalla Collezione) torna dov'era. */
export default function TornaAdAltro() {
  const loc = useLocation();
  const navigate = useNavigate();
  // letto all'arrivo: le scelte fatte nella pagina riscrivono l'indirizzo sul posto
  const [daAltro] = useState(() => loc.key === "default" || (loc.state as { da?: string } | null)?.da === "altro");
  if (daAltro)
    return (
      <Link className="torna" to="/altro">
        <IconaIndietro />
        Altro
      </Link>
    );
  return (
    <button type="button" className="torna" onClick={() => navigate(-1)}>
      <IconaIndietro />
      Indietro
    </button>
  );
}
