---
name: profumo-nuovo
description: Aggiungere un profumo a Sillage, correggerne uno o cambiargli identità (versione sbagliata), e poi sistemare tutto quello che ne dipende. Usala quando l'utente manda una cartolina o una schermata di Fragrantica, dice «aggiungilo», «l'ho preso», «è la versione sbagliata», «correggi i dati di…», o dopo qualunque profumo entrato o cambiato nel database.
---

# Un profumo nuovo (o corretto) in Sillage

Regola dell'utente (1/12): **ogni volta che si aggiunge o si corregge un profumo, si verifica cos'altro va
sistemato**. Il profumo da solo non basta: consigli d'acquisto e layering sono testi scritti a mano e non si
aggiornano da soli. Rispondi in italiano semplice, con un riepilogo breve di cosa hai fatto e cosa manca.

## 1. I dati, precisissimi

- Servono **la cartolina di Fragrantica** (app Fragrantica ▸ scheda ▸ Condividi ▸ salva immagine) e **la schermata
  della piramide**. Dal sito di Fragrantica non si prende niente da soli (blocca gli accessi automatici). Se manca
  qualcosa, chiedilo all'utente: dì esattamente quale immagine serve.
- Salva le immagini in `SchedeProfumiFragrantica/Marchio_NomeProfumo.<ext>` (e `_piramide.png`): fuori da git.
- Misura con il lettore dell'app, non a occhio: in `app/` (dopo `npm ci`) uno script usa
  `strumenti/cartolina-node.mjs` → `carica()` → `misuraCartolina` (accordi con la forza, stagioni a cento, giorno),
  `ritagliaBoccetta` (la foto) e `proposte.ts` (`moduloVuoto`, `coloreDa`, `occasioniDa`, `scheda`). Il webp va
  convertito prima in PNG. Il link: il QR in alto a destra (OpenCV, ingrandito e con bordo bianco), senza `utm_`.
- Le scritte (nome, marca, voto, voti, durata, scia, note) leggile tu dall'immagine; la concentrazione dalla boccetta.
- **La scia**: la cartolina arrotonda in su («Forte» anche se i voti dicono moderata). Vale la barra più votata nella pagina
  di Fragrantica (sezione Prestazioni): moderata = Moderato, intensa = Forte, enorme = Enorme. Le ore vanno bene dalla cartolina.
- **Prima di scrivere controlla la versione**: stesso nome, anni diversi = profumi diversi (Valentino Uomo 2014 e 2021).
  Il numero nel link di Fragrantica deve essere quello della cartolina.

## 2. Scrivere nel database

- **Profumo nuovo**: `POST /api?azione=aggiungi` con la chiave (`.dev.vars`, mai in chiaro) e
  `dati = {cliente, scheda, possesso: {tipo, ml, note}, foto: {tipo: "image/webp", dati: base64}}`
  (`ponte/LEGGIMI.md`, «Aggiungi profumo»). Va nella vetrina di Danilo; per un'altra persona `per=<persona>`.
  Niente note personali se l'utente non le vuole.
- **Correzioni** (anche ml, piramide arrivata dopo, cambio di versione): voci in `data/correzioni.json` con `da`
  uguale al valore attuale, poi `node ponte/applica.mjs --prova` e `node ponte/applica.mjs`. Nomi di colonna del
  foglio: `piramide` è la piramide (nell'app `note`), `note` è l'elenco delle note (nell'app `noteElenco`),
  `descrizione` è il racconto.
- **Foto di un profumo che c'è già**: il webp va in `app/public/img/`, si pubblica (serve il via libera per `main`),
  e solo quando è online la correzione `img`.
- Controlla sempre il risultato su `GET /api?fresco=1`.

## 3. Cosa sistemare dopo (sempre)

Leggi i dati veri dal ponte (`/api?fresco=1`: `profumi`, `consigli`, `layering`), non dalla copia notturna.

1. **Acquisti** (tab Consigli e ConsigliVoci): il profumo chiude una lacuna aperta? Allora le sue voci passano nel
   gruppo «Coperto di recente» (`consiglio` = il nome di quel gruppo, `titolo` = «Lacuna → Nome № id», dettaglio
   riscritto) e la riga della lacuna si svuota tutta (una riga vuota sparisce dall'app). Correggi anche i testi che
   contano o elencano profumi («ce l'hai solo in…», «sei profumi da palestra…») guardando i dati veri.
   Correzioni con `tab`, `chiave` (`nome` / `titolo`), `valore`; la chiave si cambia per ultima.
2. **Layering**: le ricette che lo nominano sono ancora giuste? Se il profumo si presta a una ricetta nuova,
   **proponila all'utente** e aggiungila solo col suo sì.
3. **Racconti** di altri profumi che lo citano, note/chip (il filtro delle note cerca per parola dentro la piramide:
   di solito basta), foto e piramide presenti.
4. **Descrizione artistica**: per un profumo nuovo la scrive da sola l'AI del ponte in pochi minuti. Rileggila: se è piatta o
   sbagliata riscrivila (colonna `artistica`, `data/correzioni.json`); se il profumo ha cambiato versione, controlla che valga ancora.
5. **Le prove** contano i profumi da `data/profumi.json`: non scrivere numeri fissi.
6. Numeri, mappa olfattiva, Guida, Consigliami e «Quando te lo consiglierei» si ricalcolano da soli: guarda solo che
   il profumo abbia stagioni e occasioni sensate. Per un parere su dove si colloca, `postiDi` di
   `src/componenti/QuandoConsigliato.tsx` e `similiA` di `src/profumo.ts` sulla vetrina.
7. Aggiorna `LAVORI.md` (riga in «Fatto»).

## 4. Il riepilogo all'utente

Cosa è cambiato (dati, foto, piramide), cosa hai sistemato nelle altre sezioni, cosa manca da lui (schermate, ml,
via libera per pubblicare). Se sbaglia versione, la colpa non va data a lui senza aver controllato le immagini che
aveva già mandato.
