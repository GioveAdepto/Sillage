/* Sillage si usa come un'app installata, non come una pagina web (scelta dell'utente del 30/11). Qui le cose che
   il CSS non basta a fermare; il resto sta in stile/base.css («Come un'app»).
   - Il pinch: iOS ignora user-scalable=no del viewport, quindi le due dita si fermano sugli eventi gesture* di
     Safari. Lo scroll e i tocchi normali non passano di qui.
   - Il menu del tocco lungo (salva immagine, apri link…): sul telefono non c'è, tranne nei campi di testo, dove
     servono incolla e copia. Col mouse il tasto destro resta. */
const nelTesto = (t: EventTarget | null) => t instanceof Element && !!t.closest("input, textarea, select, [contenteditable]");

export function comeUnApp() {
  for (const t of ["gesturestart", "gesturechange"])
    document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  if (matchMedia("(pointer: coarse)").matches)
    document.addEventListener("contextmenu", (e) => {
      if (!nelTesto(e.target)) e.preventDefault();
    });
}
