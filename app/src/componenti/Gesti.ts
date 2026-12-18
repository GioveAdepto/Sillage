import { useEffect, useRef, type RefObject } from "react";

/* I gesti della scheda (Boutique di vetro, tappa 4). Partono dalla vetrina in alto (boccetta, nome, misure):
   - di lato, col dito o col mouse: il profumo prima o dopo, con un po' di molla (sotto la soglia torna a posto);
   - in giù, quando la pagina è in cima: la scheda si chiude (come «Collezione» in alto).
   Il contenuto (`mobile`) si sposta col dito; superata la soglia esce di lato o in basso e solo dopo si naviga.
   Con «riduci movimento» i gesti restano, senza animazioni. */
export interface Gesti {
  prima?: () => void;
  dopo?: () => void;
  chiudi: () => void;
}

const MOLLA = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export function useGesti(zona: RefObject<HTMLElement | null>, mobile: RefObject<HTMLElement | null>, gesti: Gesti, riduci: boolean) {
  const g = useRef(gesti);
  g.current = gesti;
  useEffect(() => {
    const z = zona.current,
      m = mobile.current;
    if (!z || !m) return;
    let d: { x0: number; y0: number; dx: number; dy: number; dir: "h" | "v" | null; v: number; ult: number; t: number } | null = null;
    let spostata = false;
    const inizia = (x: number, y: number) => {
      d = { x0: x, y0: y, dx: 0, dy: 0, dir: null, v: 0, ult: 0, t: performance.now() };
      spostata = false;
    };
    const muovi = (x: number, y: number, e: Event) => {
      if (!d) return;
      const dx = x - d.x0,
        dy = y - d.y0;
      if (!d.dir) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.2) d.dir = "h";
        else if (dy > 0 && window.scrollY <= 2) d.dir = "v";
        else {
          d = null;
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      spostata = true;
      const ora = performance.now();
      const pos = d.dir === "h" ? dx : dy;
      d.v = (pos - d.ult) / Math.max(1, ora - d.t);
      d.ult = pos;
      d.t = ora;
      if (d.dir === "h") {
        // senza un profumo da quella parte il dito trova resistenza
        const c = (dx > 0 && !g.current.prima) || (dx < 0 && !g.current.dopo) ? 0.2 : 0.6;
        d.dx = dx;
        m.style.transform = `translateX(${dx * c}px)`;
        m.style.opacity = String(1 - Math.min(0.4, Math.abs(dx * c) / 600));
      } else {
        d.dy = Math.max(0, dy);
        m.style.transform = `translateY(${d.dy * 0.6}px) scale(${1 - Math.min(d.dy, 500) / 2400})`;
      }
    };
    const pulisci = () => {
      m.style.transform = "";
      m.style.opacity = "";
    };
    const esci = (verso: string, poi: () => void) => {
      if (riduci) {
        pulisci();
        return poi();
      }
      const a = m.animate([{ transform: m.style.transform, opacity: m.style.opacity || "1" }, { transform: verso, opacity: 0 }], {
        duration: 260,
        easing: "cubic-bezier(0.4, 0, 1, 1)",
        fill: "forwards"
      });
      a.onfinish = () => {
        // la scheda resta la stessa (cambia solo il profumo): lo spostamento del dito va tolto, se no la pagina nuova
        // resta spostata di lato, mezza fuori dallo schermo
        pulisci();
        poi();
        a.cancel();
      };
    };
    const torna = () => {
      const da = m.style.transform;
      m.style.transform = "";
      m.style.opacity = "";
      if (!riduci && da) m.animate([{ transform: da }, { transform: "none" }], { duration: 520, easing: MOLLA });
    };
    const fine = () => {
      if (!d) return;
      const x = d;
      d = null;
      if (x.dir === "h") {
        const vai = Math.abs(x.dx) > 80 || Math.abs(x.v) > 0.5;
        const f = x.dx > 0 ? g.current.prima : g.current.dopo;
        if (vai && f) esci(`translateX(${x.dx > 0 ? 45 : -45}%)`, f);
        else torna();
      } else if (x.dir === "v") {
        if (x.dy > 110 || x.v > 0.6) esci("translateY(40%) scale(0.9)", g.current.chiudi);
        else torna();
      }
    };
    const ts = (e: TouchEvent) => inizia(e.touches[0].clientX, e.touches[0].clientY);
    const tm = (e: TouchEvent) => muovi(e.touches[0].clientX, e.touches[0].clientY, e);
    const pd = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      // la foto non si trascina via come immagine
      if (e.target instanceof HTMLImageElement) e.preventDefault();
      inizia(e.clientX, e.clientY);
    };
    const pm = (e: PointerEvent) => e.pointerType === "mouse" && muovi(e.clientX, e.clientY, e);
    const pu = (e: PointerEvent) => e.pointerType === "mouse" && fine();
    // dopo un trascinamento il clic non apre la boccetta da vicino
    const clic = (e: MouseEvent) => {
      if (spostata) {
        e.preventDefault();
        e.stopPropagation();
        spostata = false;
      }
    };
    z.addEventListener("touchstart", ts, { passive: true });
    z.addEventListener("touchmove", tm, { passive: false });
    z.addEventListener("touchend", fine);
    z.addEventListener("touchcancel", fine);
    z.addEventListener("pointerdown", pd);
    z.addEventListener("click", clic, true);
    addEventListener("pointermove", pm);
    addEventListener("pointerup", pu);
    return () => {
      z.removeEventListener("touchstart", ts);
      z.removeEventListener("touchmove", tm);
      z.removeEventListener("touchend", fine);
      z.removeEventListener("touchcancel", fine);
      z.removeEventListener("pointerdown", pd);
      z.removeEventListener("click", clic, true);
      removeEventListener("pointermove", pm);
      removeEventListener("pointerup", pu);
    };
  }, [zona, mobile, riduci]);
}

/** All'arrivo da un gesto di lato, la scheda nuova entra dalla parte giusta. */
export function entraDaLato(el: HTMLElement | null, lato: "destra" | "sinistra" | undefined, riduci: boolean) {
  if (!el || !lato || riduci) return;
  el.animate([{ transform: `translateX(${lato === "destra" ? 30 : -30}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], {
    duration: 420,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)"
  });
}
