import { useEffect, type RefObject } from "react";

/* Il riflesso sulla boccetta (Boutique di vetro, tappa 8). La boccetta resta FERMA (scelta dell'utente: ruotare o
   piegare la foto la fa sembrare un'immagine piatta): si muovono solo una fascia di luce sul vetro e il bordo verso il
   faretto, col giroscopio del telefono o col mouse. A riposo, dopo due secondi e mezzo, tornano al centro (su iPhone scorrono da soli).
   Variabili sull'elemento: --gx, --gy (dove sta la luce, in %), --rl, --rr (bordo sinistro e destro acceso, 0–1),
   --sx (l'ombra si sposta appena, px).
   Il giroscopio: su Android arriva senza chiedere. iOS invece lo dà solo dopo un permesso che non ricorda quando l'app
   si chiude, e nessuna pagina web può evitarlo: la domanda tornava a ogni apertura. Perciò dal 30/12 su iOS non si
   chiede mai, e il riflesso scorre piano da solo. */
const T = { x: 0, y: 0, tx: 0, ty: 0, ultimo: -1e9, g0: null as number | null, b0: 0, giro: false };
let ascolto = false;

function orienta(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return;
  T.giro = true;
  // il «dritto» è come tieni il telefono: lo segue piano, così conta solo il movimento
  if (T.g0 == null) {
    T.g0 = e.gamma;
    T.b0 = e.beta;
  }
  T.g0 += (e.gamma - T.g0) * 0.004;
  T.b0 += (e.beta - T.b0) * 0.004;
  T.tx = Math.max(-1, Math.min(1, (e.gamma - T.g0) / 18));
  T.ty = Math.max(-1, Math.min(1, (e.beta - T.b0) / 18));
  T.ultimo = performance.now();
}
const ascolta = () => {
  if (ascolto) return;
  ascolto = true;
  addEventListener("deviceorientation", orienta);
};

/** Un'andata e ritorno del riflesso quando scorre da solo, in millisecondi. */
const GIRO_DA_SOLO = 9000;

/** iOS: il giroscopio c'è, ma solo chiedendo il permesso ogni volta. */
const vuolePermesso = () =>
  typeof DeviceOrientationEvent !== "undefined" &&
  typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission === "function";

export function useRiflesso(rif: RefObject<HTMLElement | null>, attivo: boolean) {
  useEffect(() => {
    const el = rif.current;
    if (!el || !attivo) return;
    const daSolo = vuolePermesso();
    if (!daSolo) ascolta();
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || T.giro) return;
      const r = el.getBoundingClientRect();
      if (e.clientY > r.bottom + 40 || e.clientY < r.top - 40) return;
      T.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.2));
      T.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      T.ultimo = performance.now();
    };
    addEventListener("pointermove", mouse, { passive: true });
    let giro = 0;
    const s = el.style;
    const anima = (ora: number) => {
      giro = requestAnimationFrame(anima);
      if (document.hidden) return;
      if (ora - T.ultimo > 2500) {
        T.tx = daSolo ? Math.sin((ora / GIRO_DA_SOLO) * 2 * Math.PI) * 0.8 : 0;
        T.ty = 0;
      }
      T.x += (T.tx - T.x) * 0.07;
      T.y += (T.ty - T.y) * 0.07;
      s.setProperty("--gx", (50 + T.x * 42).toFixed(2) + "%");
      s.setProperty("--gy", (30 + T.y * 20).toFixed(2) + "%");
      s.setProperty("--rl", (Math.max(0, -T.x) * 0.8 + 0.1).toFixed(3));
      s.setProperty("--rr", (Math.max(0, T.x) * 0.8 + 0.1).toFixed(3));
      s.setProperty("--sx", (-T.x * 14).toFixed(1) + "px");
    };
    giro = requestAnimationFrame(anima);
    return () => {
      cancelAnimationFrame(giro);
      removeEventListener("pointermove", mouse);
    };
  }, [rif, attivo]);
}
