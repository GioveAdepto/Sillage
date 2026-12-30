# DESIGN.md — prontuario dello stile di Sillage

Lo stile **Boutique di nicchia** (anteprima D, prima versione, scelta dall'utente): una maison a Milano.
Di giorno travertino e avorio, la sera la stessa pietra in penombra; fili d'ottone sottili; le boccette su
mensole e piedistalli di pietra, sotto un faretto, con la loro ombra vera. Serve a disegnare una pagina nuova
senza rileggere il CSS: i nomi sono quelli esatti di `app/src/stile/`. (Lo stile dell'app di prima, «una
vetrina di notte», è nella storia di git e in `css/`, che resta solo come riferimento.)

## Colori (`app/src/stile/token.css`)

Tutti i colori sono variabili su `:root`; **il tema scuro cambia solo i valori** (`prefers-color-scheme: dark`,
segue l'iPhone, nessun interruttore). Nessun componente diverso tra i temi. `theme-color`: #F1EBE0 / #1A1714.

| Gruppo | Chiaro | Scuro | Uso |
|---|---|---|---|
| Parete | `--parete` #F1EBE0 · `--fondo-pagina` #E9E1D3 | #1A1714 · #110F0C | fondo della pagina, con le venature (`--vena`, `--vena-2`) |
| Carta | `--avorio` #F9F6EF · `--bordo-carta` #DDD2C0 · `--cornice` #D3C7B3 | #24201B · #3A332B | cartellini, carte d'avorio, bordi |
| Testo | `--inchiostro` #2A241D · `--seppia` #55493B · `--cenere` #6E6151 | #EFE7D8 · #C7BBA8 · #A3978A | testo → secondario → etichette |
| Su inchiostro | `--su-inchiostro` · `--su-inchiostro-2` | | testo sui bottoni pieni e sulle pillole scelte |
| Ottone | `--ottone` #A88748 (filo) · `--ottone-pieno` #8A6A31 · `--ottone-testo` #6B5226 | #B8975A · #C9A866 · #D9BC7E | fili, barre attuali, numeri di catalogo |
| Famiglie | `--acqua` #3F5F78 · `--bosco` #56663F · `--ambra` #8C4F2C | #8FB2CF · #A3BC8E · #D9A07C | la gemma delle tre famiglie; bosco = giusto, ambra = attenzione |
| Fili | `--filo` 22% · `--filo-2` 11% · `--filo-3` 35% | 20 · 9 · 30% | righe sottili: normale, tenue, tacche |
| Luce | `--faro*`, `--fascio`, `--alone` | caldi e bassi | faretti, fascio del piedistallo |
| Pietra | `--mensola-*`, `--plinto-*` | | mensole e piedistallo |
| Ombre | `--ombra`, `--ombra-lunga`, `--ombra-tel`, `--bordo-luce` | più scure; `--bordo-luce` 1px | `drop-shadow` delle boccette scontornate |
| Materiali | `--metallo` (lastra d'ottone), `--metallo-filo` (filo lucido), `--ottone-chiaro/-scuro`, `--su-ottone` | stessi ottoni, un po' più caldi | ottone vero: pillola scelta, fili, bordi di mensole e piedistallo |
| Rilievo | `--rilievo-carta`, `--rilievo-basso`, `--rilievo-premuto`, `--luce-bordo`, `--ombra-morbida`, `--avorio-alto`, `--lucido` | luce sul bordo quasi spenta, ombre nere | carte staccate dalla parete, pillole e bottoni in rilievo, premuti |
| Incavo | `--incavo`, `--incavo-ombra` | pietra più scura della parete | scanalature delle barre, lastre incise delle misure |
| Piastra | `--piastra`, `--su-piastra`, `--piastra-filo`, `--piastra-incisione` | **d'ottone** col testo inciso (di giorno d'inchiostro col testo d'ottone) | bottoni pieni, «Lo metto oggi», avviso |
| Grana | `--grana` (travertino), `--grana-parete` (più tenue), `--grana-carta` | pori scuri, striature chiare | texture SVG generate (nessun file), riquadri che si ripetono |
| Famiglie | `--fam-agrumi` … `--fam-minerali` (dodici), più `--fam-lavanda` e `--fam-terroso` | più chiari, stessi toni | icona e filo del medaglione delle note, losanga e asta degli accordi |
| Luce del profumo | `--luce-verde/-blu/-rosso`, `--alone-verde/-blu/-rosso` | bassi e caldi | il fascio e l'alone del piedistallo, secondo il colore del profumo |

Contrasti verificati ≥ 5:1 sui fondi; il testo inciso sulla lastra d'ottone (`--su-ottone`) resta sopra 4,5:1
anche nel punto più scuro di `--metallo`. Nessun colore scritto a mano nei componenti: si usa un token.

## Caratteri e scala

- **Cormorant Garamond** (`--f-maison`): nomi, titoli, numeri di catalogo (corsivo 500, `Nº 024`), valori grandi.
- **Jost** (`--f-dati`): dati, etichette, bottoni. Etichette `.incisa` 13px, minuscole e senza spaziatura
  (dal 29/12; maiuscolo spaziato resta solo il marchio). Le etichette non scendono sotto 10px (fa eccezione «Collezione privata» sul vetro dell'apertura, uguale
  all'immagine d'avvio); sulle lastre incise sono `--seppia` (6,3:1), non `--cenere` (4,3:1).
- Dentro l'app (`@fontsource`, solo latino): niente Google, funzionano senza rete.
- Scala tipica: marchio 36px spaziato .26em · titolo di pagina 46px · nome nella scheda 46–60px · titolo
  di sezione 27px · nome sul cartellino 24px · dati 12–14px · valori delle misure 29px.

## Componenti (classe → scopo)

| Classe | Dove | Cosa |
|---|---|---|
| `.foglio` | base.css | colonna della pagina (max 1120px), margini con le aree sicure dell'iPhone |
| `.timone`, `.remo` | base.css | barra in basso, cinque voci; filo d'ottone sopra la voce attiva |
| `.chip` (`aria-pressed`) | base.css | pillole: scelta = fondo inchiostro; `.zero` = nessun risultato |
| `.btn-filo` (`.pieno`) | base.css | bottone di maison a filo; pieno con doppio bordo d'ottone |
| `.filo-ottone`, `.sez-testa` | base, scheda.css | titoli di sezione con la linea d'ottone |
| `.scaffale`, `.voce`, `.nicchia`, `.mensola`, `.cartellino` | collezione.css | le mensole: nicchia col faretto, ripiano di pietra, cartellino d'avorio appeso a un filo |
| `.scena`, `.posa`, `.piedistallo` | scheda.css | il piedistallo col faretto e il fascio (`Piedistallo.tsx`) |
| `.misure`, `.righe`, `.traccia`, `.asta` | scheda.css | righe sottili misurate: filo, tacche ogni 25, barretta d'inchiostro (ottone = attuale) |
| `.alt`, `.alt-riga`, `.mini` | scheda.css | righe con la boccetta piccola |
| `.carta-avorio`, `.scelta` | viste, consigliami.css | carte d'avorio |
| `.tessera`, `.classifica`, `.aste`, `.segmenti` | viste.css | tessere, classifiche, barre di Numeri |
| `.cassetto`, `.fondale`, `.foglietto`, `.voce-menu` | rifiniture, rifinita.css | fogli dal basso: filtri, «Dove vai?», menu «…» della scheda (`Foglietto.tsx`) |
| `.chip.scelto`, `.ordina`, `.tondo`, `.parti`, `.dove`, `.indice-gruppo` | rifinita.css | vedi «Boutique rifinita» |
| `.avviso`, `.aggiornamento` | diario, rifiniture.css | avvisi brevi, «versione nuova» |
| `.ingresso`, `.ingresso-carta`, `.ingresso-cambio` | rifiniture.css | l'ingresso di chi non è entrato: la lastra smerigliata e un cartoncino d'avorio con doppio filo d'ottone; il bottone spento resta a filo |
| `.aggiungi`, `.ag-*` | aggiungi.css | Aggiungi profumo: `.ag-passi` (cinque passi, filo d'ottone su quelli fatti, d'inchiostro su quello di ora), `.ag-rullino` (riquadro tratteggiato d'ottone per scegliere un'immagine), `.ag-campo` (etichetta incisa e riga sotto; `.dubbio` = riga **ambra** + `.ag-perche`), `.ag-righe` (le righe misurate con il valore modificabile), `.ag-scena` (piedistallo semplice), `.ag-opzione` (due scelte affiancate), `.ag-nota` (pillola da togliere), `.ag-avviso`, `.ag-in-attesa` (puntino d'ottone che pulsa: aspetta la rete) |
| `.gettone`, `.med`, `.striscia-accordi`, `.gemma-acc` | materiali.css | note col medaglione della famiglia, colori degli accordi (vedi «Note, accordi e luce») |
| (i materiali) | materiali.css | si carica per ultimo e dà spessore ai pezzi qui sopra: vedi «Materiali» |
| `.senza-foto` | aggiungi.css | un profumo senza foto: la sagoma di una boccetta di pietra |

## Materiali: pietra e ottone (`materiali.css`)

Direzione B scelta dall'utente il 20/11/2026 («meno piatta»). Gli altri fogli disegnano forma e misure;
`materiali.css` (ultimo import di `main.tsx`) aggiunge la materia, solo con i token qui sopra. Toglierlo riporta
la grafica piatta di prima.

- **Parete**: venature di prima + `--grana-parete`. **Mensole e piedistallo**: lastra di travertino con
  `--grana`, la luce del faretto sul piano, il bordo d'ottone lucido (luce sopra, `--metallo-filo`, ombra sotto).
  Le nicchie hanno i lati in penombra.
- **Cartellini** e **carte d'avorio** (`.scelta`, `.carta-avorio`): carta con la grana, cornice d'ottone interna
  (`outline` a −5/−7px), `--rilievo-carta`. Il cartellino è appeso a un occhiello d'ottone (`::before`: il
  `::after` resta alla casella del Confronta). Il bagliore d'arrivo si somma al rilievo.
- **Pillole**: avorio in rilievo; quella scelta è una targhetta `--metallo` con la scritta incisa, e una luce ci
  passa sopra una volta (`lucida`). **Bottoni**: a filo su carta in rilievo; pieni come `--piastra` con il filo
  interno (`outline`, mai sopra il fuoco della tastiera). Premuti scendono di 1px.
- **Barre** (`.traccia`, `.asta-barra`, `.cl-barra`): scanalatura `--incavo` con l'asta arrotondata dentro;
  le tacche ogni 25 restano sopra e sotto; l'asta «ora» è d'ottone.
- **Lastre incise**: le misure della scheda e di Numeri, gli strumenti di Consigliami (pietra scavata col filo
  d'ottone in cima, valori d'ottone).
- **Fili**: 2px di `--metallo-filo`; i titoli di sezione finiscono con una losanga d'ottone.
- **Barra in basso**: binario d'ottone sopra, ombra sulla pagina, losanga e bagliore sulla voce attiva.
- **Altro**: ogni voce è una lastra d'avorio, la freccia in un tondo d'ottone.

## Note, accordi e luce del profumo

Scelti dall'utente il 27/11/2026, fra tre idee in anteprima.

- **Famiglie** (`app/src/note.ts`): agrumi, fiori, legni, spezie, erbe e foglie, mare e ozono, frutti, ambra e
  resine, golosi e liquori, muschi, tabacco cuoio e incenso, minerali. Le 145 note della collezione sono assegnate
  a mano; una nota nuova si riconosce da una parola («legno di…», «muschio…»), altrimenti resta senza famiglia
  (losanga d'ottone). Gli accordi hanno lo stesso colore della loro famiglia (più lavanda/iris/violetta e terroso).
- **Piramide**: ogni nota è un `.gettone` con il `.med` (medaglione d'avorio, filo e icona del colore della famiglia,
  `componenti/Famiglie.tsx`). Le icone sono a filo come quelle della barra in basso, 24×24, tratto 1,35.
- **Accordi**: `.striscia-accordi` (i colori in proporzione alla forza), poi le righe `.righe.accordi` con la
  `.gemma-acc` e l'asta del colore dell'accordo (velo `--lucido` sopra). Stagioni e il resto restano d'inchiostro.
- **Luce**: `.verde/.blu/.rosso .scena` cambiano `--fascio` e `--alone` (la classe del colore sta su `.scheda` e su
  `.scelta` di Consigliami).

## Movimento

- Curva `--curva` cubic-bezier(.22,1,.36,1); durate 250ms (colori), 450–900ms (barre, boccette), 1150ms (il vetro che si schiarisce).
- Le boccette si posano sulla mensola alla prima apertura (`posa`, a cascata); le barre si allungano (`misura`).
- Teca → scheda: View Transition della boccetta (`boccetta-ID`); nella scheda la boccetta ondeggia (`in-mano`),
  toccata si guarda da vicino (`.esame`).
- Apertura, «il vetro si schiarisce» (18/12, al posto delle ante di travertino): una lastra di vetro smerigliato
  vero (`.brina`, `backdrop-filter` + grana `--smeriglio`, luce sulla lastra) con la S di Sillage incisa
  (`--incisione*`). Il velo opaco (`.brina-velo`, uguale alla schermata d'avvio dell'iPhone) si alza quando la
  collezione è pronta, passa un riflesso (`.brina-lampo`) e il vetro si schiarisce dal centro con un bordo
  irregolare e un velo d'acqua che si ritira (`.brina-orlo`; la maschera la disegna `Brina.ts`). Niente
  `mix-blend-mode` dentro la lastra: spegne lo sfocato. Per chi non è entrato la lastra resta sotto il cartoncino
  d'ingresso (`.ingresso`) e si schiarisce quando entra; con «meno movimento» l'ingresso resta, senza animazione.
- Luce sul vetro: col mouse la nicchia si inclina (`--rx`, `--ry`) e un riflesso la segue; col dito un riflesso
  passa una volta (`.riflesso.passa`), senza toccare lo scorrimento.
- La luce che passa sulla pillola appena scelta (`lucida`, 900ms) e il bottone che scende di 1px quando si preme.
- **`prefers-reduced-motion`** spegne tutto: animazioni, voli, inclinazioni, riflessi, vetrina.

## Boutique di vetro (in preparazione, scelta il 17/12/2026)

Il passo dopo «pietra e ottone»: piano a tappe in `LAVORI.md`, modello nell'anteprima approvata. Finché non è
pubblicata, quello che segue è il progetto, non lo stato dell'app.

- **Fatto (tappa 1, `stile/vetro.css`, ultimo import di `main.tsx`; toglierlo riporta «pietra e ottone»)**: la parete
  passa da `body` a `html`; **lastre di vetro** `--vetro`/`--vetro-alto` con `--vetro-sfoca` (blur 20px, saturazione
  1,5), bordo `--vetro-bordo`, `--vetro-ombra`, cornice d'ottone interna `--vetro-cornice`, angoli 22px, su `.scelta`,
  `.carta-avorio`, `.indice-voce`, `.cf-testa`, `.sett-proposta`, `.cassetto`, `.avviso`; con «riduci trasparenza» di
  iOS tornano piene. **Aura** (`componenti/Aura.tsx`, nel `Guscio`): tre macchie sfocate fisse dietro tutto, colori
  `--aura-1/2/3` (d'ottone di base; `useAura(p)` mette quelli delle famiglie dei primi accordi del profumo, ripiego
  sul `colore`), forza `--aura-forza`. La usano Scheda e Consigliami (il primo consiglio).
- **Fatto (tappa 2)**: la **barra in basso** (`.timone` in `vetro.css`) è una capsula di vetro sospesa a 12px dal fondo
  (14px ai lati, larga al massimo 560px, angoli tondi, `--vetro-alto` con `--vetro-sfoca`), il filo d'ottone ridotto a un
  tratto di luce sul bordo alto, la losanga d'ottone che brilla sopra l'icona attiva; `--altezza-timone` passa a 74px
  così le cose appoggiate alla barra salgono. Ordine: Consigliami, Collezione, Diario, Numeri, Altro.
- **Fatto (tappe 3–9)**, tutto in `vetro.css` più i componenti:
  - **Luce** (`componenti/Luce.tsx`, `useLuce` nel Guscio): mattina 5–11 fredda, pomeriggio neutra, sera 17–22 calda,
    notte fioca; con la pioggia (meteo di meno di tre ore) grigia. Mette su `<html>` `--luce-rgb`, `--luce-forza`,
    `--aura-sat`, `--aura-buio`, `data-luce`, `data-vapore`; il tema scuro abbassa con `--luce-k` (0,5).
  - **Piedistallo** (`Piedistallo.tsx`): lastra di vetro, filo d'ottone, `numero` inciso (`.inciso`); la boccetta non
    ondeggia più (né da vicino). **Riflesso** (`Riflesso.ts`): `.riflesso.vivo` e `.riflesso.orlo` mascherati sulla sagoma,
    guidati da `--gx/--gy/--rl/--rr/--sx`. **Vapore** (`Vapore.tsx`, `canvas.vapore`): fluido WebGL2, ripiego WebGL1.
  - **Consigliami**: il consiglio subito sotto la data, testata «Il consiglio di oggi pomeriggio · sereno», «Lo metto oggi»
    subito sotto il nome, titoletto «Perché proprio lui» sopra i motivi.
  - **Scheda**: `Gesti.ts` (di lato: profumo prima/dopo nell'ordine «recenti» della stessa vetrina, con molla; in giù dalla
    cima: chiude), `.maniglia` in alto, `.ghiera` (accordi), `.fiale` (stagioni, la attuale d'ottone), `.piramide` in lastra.
  - **Collezione**: `.piu-ottone` in testata, nicchie con un velo di vetro, cartellini di vetro.
  - **Altre pagine**: lastre su diario-chiave, appunto, stato della chiave, cartolina e attesa di Aggiungi, ingresso,
    invito della scheda pubblica, avviso di aggiornamento.
- Da fare: fogli dal basso in vetro; «Lo metto oggi» accende l'aura un attimo.
- **Luce**: `--luce-rgb` (r,g,b) e `--luce-forza` (già in `vetro.css`, fissi) secondo ora e meteo; la usano fascio, alone del piedistallo, bordo
  luminoso della boccetta e vapore. Notte: velo scuro sull'aura; pioggia: aura poco satura, luce grigia.
- **Piedistallo di vetro**: lastra smerigliata col filo d'ottone sopra e il **numero di catalogo inciso** sul fronte
  (Cormorant corsivo 21px, `--ottone-testo`). Niente numero grande dietro la boccetta.
- **Boccetta**: ferma. Si muovono solo un riflesso (fascia di luce mascherata sulla sagoma) e il bordo verso il faretto,
  col giroscopio (Android) o col mouse, e a riposo tornano al centro; su iPhone scorrono piano da soli, perché iOS
  richiederebbe il consenso al giroscopio a ogni apertura (30/12). Mai ruotare o piegare la foto.
- **Vapore**: dietro la boccetta, ai lati, lento; colore = colore del profumo mescolato alla luce. Interattivo col dito.
  A riposo 30 fotogrammi al secondo (dal 28/12, per consumare meno), a piena velocità mentre il dito lo smuove.
- **Barra in basso**: capsula di vetro sospesa a 14px dal fondo, losanga d'ottone sopra la voce attiva; Consigliami
  per prima.
- **Accordi a ghiera** (anello SVG a spicchi coi colori di famiglia) e **stagioni come fiale** che si riempiono (con
  l'onda); il resto delle misure resta a righe incise.
- **Movimento in più**: scorrere tra profumi con le boccette che arrivano con un filo di ritardo; scheda che si chiude
  trascinandola giù (molla se non arriva alla soglia); la boccetta vola dalla nicchia alla scheda (View Transition,
  già oggi). Tutto spento con «meno movimento».

## Boutique rifinita (`rifinita.css`, scelta il 29/12/2026)

Gli stessi materiali con meno segni; **dove contraddice le sezioni sopra vince questa** (si carica per ultima).

- **Forme**: tutto è parente della barra in basso. Pillole, bottoni, «Lo metto oggi» (58px) e targhe a capsula
  (`--capsula`); lastre 22px, carta di Consigliami e fogli dal basso 28px. Una cornice sola per volta: via i doppi fili.
- **Titoli** in Cormorant (`.sez-testa h3` 27px), senza filo né losanga accanto. Puntini tondi, mai losanghe, tranne
  sulla voce accesa della barra. Niente numeri romani tra i motivi di Consigliami: punto d'ottone a favore, d'ambra per i «ma».
- **Parete** di travertino senza le righe (`--vena` trasparente). **Cartellino**: solo testo sotto la mensola; si accende
  (`illumina`) arrivando da un'altra pagina.
- **Misure** in una lastra sola coi separatori; **barre** lisce da 6px senza tacche; niente ghiera degli accordi;
  la **piramide** dice quando si sente ogni piano («subito», «dopo un'ora», «fino a N ore»: N è la durata).
- **`.ore-lastra`** («Ora per ora», nella scheda sopra la piramide): fascia rettangolare alta 72px, sempre piena, coi colori
  `--fam-*` delle note, che sbiadisce verso la fine; cursore d'inchiostro, ore dell'orologio sotto. Mai a goccia o a fuso.
- **Filtri**: una riga sola; quelli scelti in testa, d'ottone con la × (`.chip.scelto`). `.ordina` è un `<select>` vero,
  trasparente sopra il nome dell'ordine: lo apre il telefono.
- **`.parti`**: le quattro parti della scheda, in Cormorant 20px col filo d'ottone sotto quella aperta; restano in cima
  scorrendo (`.ferma` dà il fondo). **`.dove`**: le pillole scorrono e sfumano, «Tutte» resta ferma a destra.
- **Rosso** `--togli` solo per togliere un profumo.
- Bocciate dall'utente, da non riproporre: macchie colorate a goccia («a scia»), pareti di marmo, noce, velluto.

## Misure, punti di rottura, iPhone

- Quello che non torna (da controllare) è **ambra** (`--ambra`), quello che va bene **bosco** (`--bosco`).
- Margini 20px (`--margine`); barra in basso: capsula di 62px sospesa a 12px (`--altezza-timone` 74px) + area sicura.
- 600px: le mensole passano da 2 colonne a quante ne stanno (min 184px). 960px: Scheda, Consigliami, Diario e
  Numeri su due colonne.
- Prove a 390px (iPhone) e 1440px, in chiaro e in scuro: nessuno scorrimento orizzontale.

## Ricetta: una pagina nuova

1. Un file in `app/src/pagine/`, un indirizzo in `app/src/rotte.tsx` (nessuna memoria: le scelte nell'indirizzo).
2. In testa `Testata` (titolo, testo) da `componenti/Righe.tsx`; le parti in `Sezione`. Il titolo è la voce del menu che
   apre la pagina; se sta sotto Altro, `daAltro` mette il tasto per tornare (`TornaAdAltro.tsx`).
3. Profumi nominati: `Tessera` o righe con `Mini`, che portano alla teca (`#/?vedi=ID`).
4. Solo token di `token.css`; provare in chiaro e in scuro, a 390px e largo, con «meno movimento».
