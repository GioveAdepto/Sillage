/* Il vetro che si schiarisce (Apertura.tsx e Ingresso.tsx): una lastra di vetro smerigliato copre lo schermo e si
   schiarisce dal centro con un bordo irregolare, come l'appannatura che svanisce. Il bordo è una maschera disegnata
   a ogni fotogramma su una tela piccola (128 px di larghezza, ingrandita e sfumata dal browser): distanza dal centro
   più un rumore frattale fisso, così il vetro si ritira a chiazze e non a cerchio. Un velo d'acqua più chiaro segue il
   bordo che si ritira. Disegnato con requestAnimationFrame, senza librerie.

   Attenzione: niente mix-blend-mode dentro la lastra o accanto a lei, perché isola il gruppo e spegne il
   backdrop-filter (lo sfocato) in Chrome. */

function rumore(L: number, A: number, seme: number): Float32Array {
  const caso = (i: number) => {
    const x = Math.sin(i * 127.1 + seme * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const g = (x: number, y: number) => caso(x * 57 + y * 131);
  const n = (x: number, y: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v;
  };
  const f = new Float32Array(L * A);
  for (let y = 0; y < A; y++)
    for (let x = 0; x < L; x++) {
      let s = 0,
        a = 0.5,
        fr = 4 / L;
      for (let o = 0; o < 5; o++) {
        s += a * n(x * fr + o * 17, y * fr + o * 31);
        fr *= 2.1;
        a *= 0.5;
      }
      f[y * L + x] = s;
    }
  return f;
}

const morbido = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Schiarisce la lastra (e il velo d'acqua sul bordo, se c'è) in `durata` ms; poi chiama `fine`. Restituisce
 *  la funzione che ferma tutto. Il centro è un po' sopra la metà, dove sta la boccetta. */
export function schiarisci(lastra: HTMLElement, orlo: HTMLElement | null, { durata = 1150, fine }: { durata?: number; fine?: () => void } = {}) {
  const r = lastra.getBoundingClientRect();
  const L = 128,
    A = Math.max(1, Math.round((128 * r.height) / Math.max(1, r.width)));
  const N = rumore(L, A, Math.random() * 100);
  const asp = r.height / Math.max(1, r.width);
  const D = new Float32Array(L * A);
  let massimo = 0;
  for (let y = 0; y < A; y++)
    for (let x = 0; x < L; x++) {
      const d = Math.hypot(x / L - 0.5, (y / A - 0.42) * asp);
      D[y * L + x] = d;
      if (d > massimo) massimo = d;
    }
  const tela = document.createElement("canvas"),
    tela2 = document.createElement("canvas");
  tela.width = tela2.width = L;
  tela.height = tela2.height = A;
  const c1 = tela.getContext("2d"),
    c2 = tela2.getContext("2d");
  if (!c1 || !c2) {
    fine?.();
    return () => {};
  }
  const im1 = c1.createImageData(L, A),
    im2 = c2.createImageData(L, A);
  const maschera = (el: HTMLElement, url: string) => {
    el.style.setProperty("-webkit-mask-image", url);
    el.style.maskImage = url;
  };
  const disegna = (t: number) => {
    const R = t * (massimo + 0.45) - 0.12;
    for (let i = 0; i < L * A; i++) {
      const v = D[i] + (N[i] - 0.5) * 0.42; // il bordo irregolare
      im1.data[i * 4 + 3] = morbido(R - 0.04, R + 0.09, v) * 255; // 255 = ancora smerigliato
      im2.data[i * 4 + 3] = Math.exp(-((v - R - 0.03) ** 2) / 0.0009) * (1 - t * 0.6) * 255; // il velo sul bordo
    }
    c1.putImageData(im1, 0, 0);
    maschera(lastra, `url(${tela.toDataURL()})`);
    if (orlo) {
      c2.putImageData(im2, 0, 0);
      maschera(orlo, `url(${tela2.toDataURL()})`);
    }
  };
  let attivo = true;
  const t0 = performance.now();
  const passo = (ora: number) => {
    if (!attivo) return;
    const k = Math.min(1, (ora - t0) / durata);
    // veloce all'inizio, poi lento verso i bordi, come l'acqua che evapora
    disegna(1 - Math.pow(1 - k, 2.4));
    if (k < 1) requestAnimationFrame(passo);
    else fine?.();
  };
  disegna(0);
  requestAnimationFrame(passo);
  return () => {
    attivo = false;
  };
}
