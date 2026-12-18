import { useEffect, type RefObject } from "react";

/* Il riflesso sulla boccetta (Boutique di vetro, tappa 8). La boccetta resta FERMA (scelta dell'utente: ruotare o
   piegare la foto la fa sembrare un'immagine piatta): si muovono solo una fascia di luce sul vetro e il bordo verso il
   faretto, col giroscopio del telefono o col mouse. A riposo, dopo due secondi e mezzo, tornano al centro.
   Variabili sull'elemento: --gx, --gy (dove sta la luce, in %), --rl, --rr (bordo sinistro e destro acceso, 0–1),
   --sx (l'ombra si sposta appena, px).
   Il giroscopio: iOS lo dà solo dopo un permesso chiesto dentro un tocco «completo» (click o fine del tocco: un
   pointerdown non vale, ed era per questo che prima non chiedeva niente). Si chiede al primo tocco in qualunque punto
   della pagina dove c'è una boccetta, una volta per apertura dell'app (nessuna memoria tra un'apertura e l'altra,
   regola dell'utente); se iOS rifiuta la richiesta perché non era un tocco valido, si riprova al tocco dopo.
   Android lo dà senza chiedere. */
const T = { x: 0, y: 0, tx: 0, ty: 0, ultimo: -1e9, g0: null as number | null, b0: 0, giro: false };
let ascolto = false,
  chiesto = false;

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

type ConPermesso = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

/** Da chiamare dentro un tocco: su iOS chiede il giroscopio (una volta per apertura), altrove non serve. */
export function chiediGiroscopio() {
  const D = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : null) as ConPermesso | null;
  if (!D || chiesto || ascolto) return;
  chiesto = true;
  if (typeof D.requestPermission === "function")
    D.requestPermission()
      .then((r) => {
        if (r === "granted") ascolta();
      })
      .catch(() => {
        chiesto = false; // non era un tocco valido: si riprova al prossimo
      });
  else ascolta();
}

export function useRiflesso(rif: RefObject<HTMLElement | null>, attivo: boolean) {
  useEffect(() => {
    const el = rif.current;
    if (!el || !attivo) return;
    // senza permesso da chiedere (Android, computer) si ascolta subito
    const D = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : null) as ConPermesso | null;
    if (D && typeof D.requestPermission !== "function") ascolta();
    // su iOS: il primo tocco completo in qualunque punto chiede il permesso
    const tocco = () => chiediGiroscopio();
    const chiede = !!D && typeof D.requestPermission === "function" && !ascolto && !chiesto;
    if (chiede) {
      addEventListener("click", tocco, true);
      addEventListener("touchend", tocco, true);
    }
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
        T.tx = 0;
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
      removeEventListener("click", tocco, true);
      removeEventListener("touchend", tocco, true);
    };
  }, [rif, attivo]);
}
