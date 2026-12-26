/* La cartolina di Fragrantica con la grafica nuova (vista la prima volta il 26/12/2026): barre degli accordi
   attaccate una all'altra e con la scritta al centro, giorno/notte e stagioni in barre sottili su una riga sola,
   con le percentuali scritte sopra, note in fila in basso, niente QR. Tarata su una cartolina vera (For Her Intense).
   Se non la riconosce restituisce null, e misuraCartolina prova con la grafica di prima. */
import type { Immagine, Misura, Riquadro, Stagioni } from "./misura";

type Rgb = [number, number, number];
const diff = (a: Rgb, b: Rgb) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const tinta = (c: Rgb) => Math.max(...c) - Math.min(...c);

const PASSO = 69 / 1200; // altezza di una barra degli accordi
const SINISTRA = 542 / 1200; // da dove partono

export function misuraNuova(img: Immagine): Misura | null {
  const W = img.width,
    H = img.height;
  if (Math.abs(W - H) > 4 || W < 500) return null;
  const X = (f: number) => Math.round(f * W);
  /** il colore medio di un rettangolino: la grana e la compressione si annullano */
  const media = (x0: number, y0: number, x1 = x0, y1 = y0): Rgb => {
    const s: Rgb = [0, 0, 0];
    let n = 0;
    for (let y = Math.round(y0); y <= Math.round(y1); y++)
      for (let x = Math.round(x0); x <= Math.round(x1); x++) {
        const i = (Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4;
        for (let c = 0; c < 3; c++) s[c] += img.data[i + c];
        n++;
      }
    return [s[0] / n, s[1] / n, s[2] / n];
  };

  // ── giorno e notte: una barra sottile tutta colorata, a sinistra, sotto la metà ──
  const colorata = (x: number, y: number) => tinta(media(x - 1, y, x + 1, y)) > 45;
  const xg0 = X(56 / 1200),
    xg1 = X(445 / 1200);
  let riga: { su: number; giu: number } | null = null;
  for (let y = X(0.6), su = -1; y <= X(0.95) && !riga; y++) {
    const piena = [0.03, 0.2, 0.4, 0.6, 0.8, 0.97].every((f) => colorata(xg0 + (xg1 - xg0) * f, y));
    if (piena && su < 0) su = y;
    if (!piena && su >= 0) {
      if (y - su >= X(0.008) && y - su <= X(0.022)) riga = { su, giu: y - 1 };
      su = -1;
    }
  }
  if (!riga) return null;
  const ym = Math.round((riga.su + riga.giu) / 2);
  const centro = (x: number) => media(x, ym - 1, x, ym + 1);
  // arancio (giorno) o blu (notte)
  let a = xg0 + 6,
    b = xg1 - 6;
  while (a > 0 && tinta(centro(a - 1)) > 45) a--;
  while (b < W - 1 && tinta(centro(b + 1)) > 45) b++;
  const caldo = (c: Rgb) => c[0] > c[2];
  const cg = media(a + 6, ym - 1, a + 9, ym + 1),
    cn = media(b - 9, ym - 1, b - 6, ym + 1);
  let giorno = 0;
  if (caldo(cg) === caldo(cn)) giorno = caldo(cg) ? b - a + 1 : 0; // una tinta sola: tutto giorno o tutta notte
  else for (let x = a; x <= b; x++) if (diff(centro(x), cg) < diff(centro(x), cn)) giorno++;
  const giornoPct = Math.round((giorno / (b - a + 1)) * 100);

  // ── stagioni: sulla stessa riga quattro binari grigi, riempiti da sinistra ──
  const fondo = media(X(0.38), ym, X(0.4), ym);
  const binari: { x0: number; x1: number }[] = [];
  for (let x = X(0.385), da = -1; x <= X(0.985); x++) {
    const dentro = diff(centro(x), fondo) > 35;
    if (dentro && da < 0) da = x;
    if (!dentro && da >= 0) {
      if (x - da > X(0.08)) binari.push({ x0: da, x1: x - 1 });
      da = -1;
    }
  }
  if (binari.length !== 4) return null;
  const piene = binari.map(({ x0, x1 }) => {
    let fine = x0 - 1;
    // il colore del riempimento: il più acceso vicino all'inizio; il binario resta grigio
    let piu: Rgb = centro(x0 + 2);
    for (let x = x0 + 2; x < x0 + X(0.012); x++) if (tinta(centro(x)) > tinta(piu)) piu = centro(x);
    const grigio = media(x1 - 8, ym, x1 - 4, ym);
    if (tinta(piu) > 50 && tinta(grigio) > 50) return 100;
    for (let x = x1; x >= x0; x--)
      if (tinta(piu) > 50 && diff(centro(x), piu) < diff(centro(x), grigio)) {
        fine = x;
        break;
      }
    return ((fine - x0 + 1) / (x1 - x0 + 1)) * 100;
  });
  const [inverno, primavera, estate, autunno] = piene;

  // ── accordi: una colonna di barre attaccate, tutte alte uguali ──
  const dubbi: string[] = [];
  const xs = X(SINISTRA);
  const passo = PASSO * W;
  const fuori = (y: number) => diff(media(xs + X(0.006), y, xs + X(0.014), y), media(xs - X(0.02), y, xs - X(0.01), y)) > 11;
  let su = -1,
    giu = -1;
  for (let y = X(0.15), da = -1; y <= riga.su; y++) {
    const dentro = y < riga.su && fuori(y);
    if (dentro && da < 0) da = y;
    if (!dentro && da >= 0) {
      if (y - da > passo * 0.8 && y - da > giu - su + 1) [su, giu] = [da, y - 1];
      da = -1;
    }
  }
  const quante = su >= 0 ? Math.min(5, Math.round((giu - su + 1) / passo)) : 0;
  const alta = quante ? (giu - su + 1) / quante : 0;
  const traccia: NonNullable<Misura["traccia"]> = [];
  for (let i = 0; i < quante; i++) {
    const y = su + alta * i;
    // sopra la scritta (che sta al centro) e sopra l'angolo arrotondato in basso
    const y0 = y + alta * 0.08,
      y1 = y + alta * 0.24;
    const colore = media(xs + 4, y0, xs + X(0.02), y1),
      sfondo = media(X(0.955), y0, X(0.97), y1);
    let dx = xs;
    for (let x = X(0.952); x > xs; x--) {
      const barra = (k: number) => diff(media(k, y0, k, y1), colore) < diff(media(k, y0, k, y1), sfondo);
      if (barra(x) && barra(x - 1) && barra(x - 3)) {
        dx = x;
        break;
      }
    }
    traccia.push({ su: Math.round(y), giu: Math.round(y + alta) - 1, sx: xs, dx });
  }
  const piena = traccia.length ? traccia[0].dx - xs + 1 : 1;
  const accordi = traccia.map((t) => Math.min(100, Math.round(((t.dx - xs + 1) / piena) * 100)));
  if (!accordi.length) dubbi.push("Non trovo le barre degli accordi.");
  else if (accordi.some((v, i) => i > 0 && v > accordi[i - 1] + 1)) dubbi.push("Gli accordi non scendono in ordine: controllali sulla cartolina.");
  const somma = piene.reduce((s, v) => s + v, 0);
  if (Math.abs(somma - 100) > 5) dubbi.push(`Le stagioni misurate fanno ${Math.round(somma)} invece di 100: guardale sulla cartolina.`);

  // la boccetta: a sinistra delle barre, da sotto il titolo a sopra il voto
  const alto = Math.max(0, (su >= 0 ? su : X(321 / 1200)) - X(99 / 1200));
  const boccetta: Riquadro = { x: X(0.04), y: alto, w: X(0.38), h: riga.su - X(204 / 1200) - alto };
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    accordi,
    // le percentuali sono scritte arrotondate e a volte fanno 99 o 101: non si riportano a 100
    stagioni: { inverno: Math.round(inverno), primavera: Math.round(primavera), estate: Math.round(estate), autunno: Math.round(autunno) },
    stagioniGrezze: { inverno: r1(inverno), primavera: r1(primavera), estate: r1(estate), autunno: r1(autunno) } satisfies Stagioni,
    giornoPct,
    boccetta,
    dubbi,
    traccia,
    nuova: { riga: riga.su, binari }
  };
}
