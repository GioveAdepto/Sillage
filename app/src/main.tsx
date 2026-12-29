import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/jost/latin-400.css";
import "@fontsource/jost/latin-500.css";
import "./stile/token.css";
import "./stile/base.css";
import "./stile/collezione.css";
import "./stile/scheda.css";
import "./stile/pagine.css";
import "./stile/consigliami.css";
import "./stile/diario.css";
import "./stile/viste.css";
import "./stile/rifiniture.css";
import "./stile/aggiungi.css";
import "./stile/materiali.css";
import "./stile/vetro.css";
import "./stile/rifinita.css";
import { DatiProvider } from "./dati";
import { MeteoProvider } from "./meteo-contesto";
import { AvvisiProvider } from "./componenti/Avvisi";
import { router } from "./rotte";
import { riprendiDallAppDiOggi } from "./migrazione";
import { comeUnApp } from "./comeApp";

// prima di leggere qualunque cosa: quello che l'app di oggi ha lasciato sul telefono
riprendiDallAppDiOggi();
comeUnApp();

createRoot(document.getElementById("radice")!).render(
  <StrictMode>
    <DatiProvider>
      <MeteoProvider>
        <AvvisiProvider>
          <RouterProvider router={router} />
        </AvvisiProvider>
      </MeteoProvider>
    </DatiProvider>
  </StrictMode>
);
