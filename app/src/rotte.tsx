import { createHashRouter, Navigate, useLocation } from "react-router";
import Guscio from "./componenti/Guscio";
import Collezione from "./pagine/Collezione";
import Scheda from "./pagine/Scheda";
import Altro from "./pagine/Altro";
import Aggiungi from "./pagine/Aggiungi";
import Correggi from "./pagine/Correggi";
import SchedaPubblica from "./pagine/SchedaPubblica";
import Consigliami from "./pagine/Consigliami";
import Diario from "./pagine/Diario";
import Impostazioni from "./pagine/Impostazioni";
import Numeri from "./pagine/Numeri";
import Layering from "./pagine/Layering";
import Guida from "./pagine/Guida";
import Acquisti from "./pagine/Acquisti";
import Confronta from "./pagine/Confronta";
import { Vetrine, VetrinaDi } from "./pagine/Vetrine";
import Segnaposto, { IN_ARRIVO } from "./pagine/Segnaposto";

/* L'apertura è Consigliami; la Collezione sta a #/collezione. I vecchi link alla radice con dei filtri o un profumo
   da mostrare (#/?vedi=24, #/?f=recenti) portano alla Collezione con gli stessi parametri. */
function Radice() {
  const { search } = useLocation();
  return <Navigate replace to={search ? "/collezione" + search : "/consigliami"} />;
}

/* Router a cancelletto (#/profumo/24): funziona su qualunque hosting e offline,
   il server non deve conoscere le pagine. */
export const router = createHashRouter([
  {
    path: "/",
    element: <Guscio />,
    children: [
      { index: true, element: <Radice /> },
      { path: "collezione", element: <Collezione /> },
      { path: "profumo/:id", element: <Scheda /> },
      { path: "p/:id", element: <SchedaPubblica /> },
      { path: "consigliami", element: <Consigliami /> },
      { path: "diario", element: <Diario /> },
      { path: "impostazioni", element: <Impostazioni /> },
      { path: "numeri", element: <Numeri /> },
      { path: "layering", element: <Layering /> },
      { path: "guida", element: <Guida /> },
      { path: "acquisti", element: <Acquisti /> },
      { path: "confronta", element: <Confronta /> },
      { path: "vetrine", element: <Vetrine /> },
      { path: "vetrina/:di", element: <VetrinaDi /> },
      { path: "altro", element: <Altro /> },
      { path: "aggiungi", element: <Aggiungi /> },
      { path: "correggi/:id", element: <Correggi /> },
      ...IN_ARRIVO.filter((p) => !p.pronta).map((p) => ({ path: p.percorso, element: <Segnaposto pagina={p} /> })),
      { path: "*", element: <Segnaposto /> }
    ]
  }
]);
