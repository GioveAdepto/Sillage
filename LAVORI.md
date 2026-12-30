# Lavori di Sillage

A che punto siamo. Lo tiene aggiornato la chat di coordinamento, a ogni tappa e nello stesso commit.
Ultimo aggiornamento: 30 dicembre 2026.

## Fatto (su `main`, pubblicato)

| quando | cosa | unione |
|---|---|---|
| 12/11 | Database D1 originale di tutto, foglio Google come copia | `86fd934` |
| 13/11 | App rifatta in React + TypeScript, stile Boutique chiaro e scuro | `985e662` |
| 14–15/11 | Account (quelli di CheMetto), registrazione libera, vetrina per persona, chiave fuori dall'app, via «Ce l'ho» | `dfcde44` … `05305c9` |
| 14/11 | Foto delle boccette scontornate di nuovo | `9fec1e1` |
| 16/11 | Pagina d'ingresso: senza account si vede solo «Entra con il tuo account di CheMetto» | `61d2c0b` |
| 17/11 | Aggiungi profumo, con la cartolina di Fragrantica letta nel telefono (gratis) e la piramide da schermata | `10f47d9`, `ff6f178`, `6a328a4` |
| 17/11 | CheMetto: un profumo per ogni proposta di Oggi; «Oggi ho messo» nei due sensi | `8efee8f`, `d8c03dd`, `03b8618`, `02dac98` |
| 20/11 | Scheda pubblica `#/p/<id>` (il link da CheMetto, anche senza account), guida a passi in «Aggiungi profumo» (per ora senza schermate), il ponte manda a CheMetto il numero del profumo; in CheMetto (migrazione 070 e codice) il profumo si apre in Sillage da Bacheca, proposte col partner, «Chiedi un parere» e dalla «i» del foglio dei profumi | branch `guida-e-scheda-pubblica`; CheMetto `fdc20a1` e `profumo-in-sillage` |
| 21/11 | CheMetto (#24): fino a cinque profumi consigliati invece di tre, solo quelli validi (mai fuori stagione); il primo sempre (provato dall'iPhone il 24/11) | `fcfbab7` |
| 24/11 | «Correggi» un profumo dalla scheda, solo per sé (con foto, piramide, boccetta/campione, ml, note; «Torna ai dati originali»; in coda senza rete); le righe delle vetrine degli altri aprono la scheda pubblica; il ponte dà a CheMetto la vetrina di una persona (`azione=profumi`, per partner e follower; migrazione 078 di CheMetto) | branch `correggi-e-vetrine` |
| 26/11 | CheMetto: toccando un profumo, ovunque, si apre un foglio dentro CheMetto (voto, durata, scia, accordi, stagioni, giorno/sera, piramide, «Apri in Sillage»); nel profilo di una persona la sezione «Profumi» per il partner e chi la segue | CheMetto `d9a2183` (migrazione 078), `c1718d5` |
| 28/11 | Grafica meno piatta, «pietra e ottone»: travertino con la grana, ottone lucido, cartellini e carte con cornice e ombra, pillole e bottoni in rilievo, barre scavate, lastre incise; nella scheda le note col medaglione della loro famiglia (icona e colore), accordi colorati, il faretto del colore del profumo | `c690c70`, pubblicata a mano dal PC (vedi «Bloccato») |
| 24/11 | Vetrina di Andreea: 6 profumi aggiunti da Claude (Light Blue, Irresistible, Intense Cafe, Million Gold For Her, Mon Paris dalle cartoline «_Andreea»; Fatenah dalle schermate di Fragrantica e da Parfumo, stagioni stimate), come boccette senza ml; il ponte accetta `per=<persona>` solo con la chiave | `650bca4` |
| 30/11 | Leo di Maison Asrar (n. 48) nella vetrina di Danilo: dati dalla cartolina col lettore dell'app, foto ritagliata dalla cartolina, piramide da una schermata, flacone da 100 ml | database (`azione=aggiungi` e `applica.mjs`) |
| 30/11 | La Collezione si apre con i più nuovi prima («Aggiunti di recente»; a pari data il numero più alto) | `9ecd128` |
| 30/11 | GitHub ha tolto la segnalazione dell'account (bloccato dal 28/11): repo e Pages rispondono, e con l'unione `9ecd128` Workers Builds, GitHub Pages e le prove sono ripartiti da soli. Se succedesse di nuovo: pubblicare dal PC con `wrangler deploy` e il `database_id` del database D1 (vedi la storia di questo file, commit `b3d085e`) | — |
| 30/11 | «Senza filtri» in Consigliami (il più di stagione senza occasione né giorno/sera) e nel ponte per CheMetto (`alternativa` per ogni proposta, `senzaFiltri`); proposte di Oggi meno ripetitive (`VARIA`); nella scheda «Quando te lo consiglierei» | unione di `consigli-giorni-futuri` |
| 30/11 | Consigliami per i giorni dopo domani (fino a 6 giorni, dentro le previsioni del meteo; dal quarto «previsione incerta») | unione di `consigli-giorni-futuri` |
| 30/11 | Come un'app vera: niente zoom (pinch e doppio tocco), niente testo selezionabile fuori dai campi, niente menu del tocco lungo su immagini e link, niente rimbalzo della pagina; i campi sul telefono ad almeno 16px. Le prove contano i profumi da `data/profumi.json` invece di 41 fissi | unione di `come-un-app` |
| 01/12 | Valentino Uomo (n. 41) è il 2021 EDT: dati, piramide e foto della versione giusta; in Acquisti la lacuna «iris da ufficio» passa tra i gap chiusi (Valentino Uomo 2021 e Muse), Herod corretto sul tabacco; skill `profumo-nuovo` per i prossimi profumi | `8cde815`, database, branch `skill-profumo-nuovo` |
| 01/12 | Layering: 7 ricette nuove (Encre Noire → Valentino Uomo 2021, Leo → ANGELSEAR, Muse → Ginepro Nero, Uomo Signature → Valentino Uomo 2021, Leo → The One, Luna Rossa Ocean LP → Eau Givrée, Leo → Amber Oud Gold); in Acquisti Ombre Noire non è più l'unico con incenso | database, branch `ricette-nuove` |
| 30/12 | iPhone: niente più richiesta del giroscopio a ogni apertura (iOS non ricorda il consenso); il riflesso sulla boccetta scorre piano da solo. Da provare dall'iPhone | branch `consenso-giroscopio`, da unire |
| 30/12 | Dopo mezzanotte «Oggi» è la giornata che comincia: prima delle 8 Consigliami e il ponte per CheMetto scelgono dalle 8 (di sera dalle 19), non per la notte. Da provare dall'iPhone dopo mezzanotte | branch `oggi-dopo-mezzanotte` |
| 29/12 | Vapore più leggero (a riposo 30 fotogrammi al secondo) e titoli senza scritte doppie; provato dall'iPhone dall'utente | `be35ae3` |
| 26/12 | Narciso Rodriguez For Her Intense (n. 51, 2025, EDP) nella vetrina di Andreea, boccetta da 100 ml: dati dalla cartolina (grafica nuova di Fragrantica), piramide dalla schermata, foto ritagliata dalla cartolina | database (`azione=aggiungi` con `per=`) |

## Aggiungi profumo legge le schermate (27/12, unito a main)

- Una sola immagine di tutta la pagina di Fragrantica, o più schermate, o la cartolina, anche insieme. Scia e durata dai
  voti; scia in bilico (entro il 10%) scelta a mano; senza voti «da verificare»; conferma del controllo prima di Salva.
- **Da provare dall'iPhone**: una «Pagina intera» salvata in Foto (quanto è grande l'immagine e se Safari la apre), e la
  boccetta «Dalla schermata» con la pagina scura.

## Ricontrollo dei dati con Fragrantica (27/12)

- 43 profumi riletti (ANGELSEAR non ha pagina). Per la **scia vale la barra più votata**, non l'etichetta della cartolina,
  che arrotonda in su: approvato dall'utente, 29 scie cambiate (25 da Forte a Moderato, 4 da Enorme a Forte), con i testi
  che le citavano. Le durate erano coerenti con i voti. Note: Guilty EDP (peperoncino rosso, non pimento), Black Afgano
  (quattro note di fondo) e Luna Rossa Ocean Le Parfum (ambra). Applicate al database il 27/12 (49 celle); voci in `data/correzioni.json`.

## Dati mancanti (28/12, unito a main e scritto nel database: 32 celle)

- Famiglia a Noir Extreme, Pegasus, Ateeq e ai 7 di Andreea (quella dichiarata da Fragrantica); descrizione agli stessi
  e a Leo; piramide divisa a cinque di Andreea; link a Irresistible e Fatenah; scia da Forte a Moderato, dai voti, a
  Irresistible, Million Gold For Her, Mon Paris e For Her Intense. Fatenah resta senza giorno/sera: su Fragrantica nessun voto.
- Il ponte corregge anche le schede che ha solo un'altra persona; «Applica i dati» da GitHub quando il PC non c'è.
- Formati in ml dei № 1-29 e quanto resta di 24 profumi: detti dall'utente e scritti il 28/12. Resta solo ANGELSEAR.

## Descrizione artistica (28/12, unito a main)

- Un testo breve da recensione in cima ai dati di ogni scheda, anche in quella pubblica: 52 scritti da Claude, i profumi nuovi
  dall'AI gratuita di Cloudflare (`ponte/LEGGIMI.md`, «La descrizione artistica»). L'utente ha visto un confronto tra i due
  e li ha tenuti entrambi: Claude per i 52, l'AI come prima versione per i nuovi.
- **Da provare**: al primo profumo aggiunto il testo deve comparire da solo in pochi minuti.

## Layering e acquisti riletti (28/12, unito a main e scritto nel database)

- Layering: otto ricette con testi superati (scia, confronti, note) corrette; due nuove per Ateeq (Théorème Homme, Encre Noire).
- Acquisti: tolti Azzaro, Fakhar Black, Terre d'Hermès EDT, Jazz Club, Tam Dao, Herod, Asad (già in casa) e Ventana; entrano
  Black Afgano 30 ml e Asad Elixir; «Miele e tabacco → Ateeq» tra i gap chiusi.
  Sezione nuova «Odori che non hai» (criterio dell'utente: conta anche la resa al naso): Noir Extreme 50 ml, Luna Rossa Carbon EDP. Descrizione di Erba Pura col voto giusto
  (3,78). Filtri delle note: miele e oud. Guida, Numeri e Consigliami si calcolano da soli.

## In preparazione: grafica «Boutique di vetro» (scelta il 17/12)

L'utente ha scelto e approvato un'anteprima (`/mnt/project-files/grafica/anteprima-boutique-di-vetro.html` nei file
del progetto, e l'artifact «Sillage, tre strade per la grafica»): la Boutique resta (travertino, ottone, faretto,
Cormorant e Jost) e i pezzi diventano lastre di vetro smerigliato sopra la luce del profumo. Stile in `DESIGN.md`,
«Boutique di vetro». Si fa su `grafica-boutique-di-vetro`, a tappe; ogni tappa si unisce a `main` solo col via libera.

**Cosa ha detto di no** (da non rifare): fumo che esce dal tappo o a nuvolette; numero grande dietro la boccetta (va
inciso sul piedistallo); sfondo o piedistallo che si muovono col dito; boccetta che oscilla da sola; foto della boccetta
ruotata o piegata in 3D (con una foto sola sembra sempre finta: la boccetta resta ferma, si muove solo la luce).

| tappa | cosa | file | prove |
|---|---|---|---|
| 1. Fondamenta ✓ (pubblicata) | `stile/vetro.css` caricato dopo `materiali.css` (toglierlo riporta la grafica di oggi); token del vetro e dell'aura; colori dell'aura per profumo, ricavati da `colore` e dagli accordi (`note.ts`) | `token.css`, `vetro.css`, `main.tsx` | 390 e 1440px, chiaro e scuro |
| 2. Barra e apertura ✓ (pubblicata) | barra in basso a capsula di vetro che galleggia, **Consigliami per primo**; l'app si apre su Consigliami. Collezione passa a `#/collezione`; `#/?vedi=ID` (link vecchi e CheMetto) rimanda a `#/collezione?vedi=ID`; `#/profumo/ID` e `#/p/ID` restano | `Guscio.tsx`, `rotte.tsx`, `Collezione.tsx` | `prove/prova-nuova.mjs` (percorsi nuovi), CheMetto apre ancora la scheda |
| 3. Consigliami vetrina ✓ (pubblicata) | in cima il consiglio sul piedistallo di vetro col numero inciso, «Il consiglio di stasera · sereno», «Perché proprio lui» (dai motivi che il punteggio già calcola), «Lo metto oggi», poi le alternative. **Il punteggio non cambia** | `Consigliami.tsx`, `Piedistallo.tsx`, `consigliami.css` | prima/dopo identico |
| 4. Scheda ✓ (pubblicata) | aura del profumo; scorrere col dito al profumo prima e dopo (ordine della Collezione); trascina giù per chiudere; accordi a ghiera; stagioni come fiale; piramide in lastra. Restano View Transition della boccetta, «si guarda da vicino», Correggi, «Quando te lo consiglierei» | `Scheda.tsx`, `scheda.css` | percorso nel browser, View Transition |
| 5. Collezione ✓ (pubblicata) | nicchie di vetro con faretto e mensola; **«+» d'ottone** in testata che apre Aggiungi profumo; resta l'ancoraggio illuminato quando si salta a un profumo | `Collezione.tsx`, `collezione.css` | `verifica-filtri.mjs` |
| 6. Luce di ora e meteo ✓ (pubblicata) | mattina fredda e chiara, pomeriggio neutra, sera calda, notte fioca, pioggia grigia: variabili CSS dalla `meteo-contesto` già usata da Consigliami | `meteo-contesto.tsx`, `vetro.css` | le cinque luci a mano |
| 7. Vapore ✓ (pubblicata) | componente `Vapore.tsx`: simulazione di fluido WebGL2 (ripiego WebGL1 a rumore, niente con «meno movimento»), lento, sale ai lati dietro la boccetta, colore del profumo per la luce; il dito lo smuove. Solo nel piedistallo grande (Consigliami, Scheda); fermo fuori schermo e con l'app in background | `componenti/Vapore.tsx` | iPhone dell'utente: fluidità e batteria |
| 8. Riflesso ✓ (pubblicata) | boccetta ferma; un riflesso scorre sul vetro e il bordo verso il faretto si accende, col giroscopio (Android) e col mouse; su iPhone da solo dal 30/12 | `Piedistallo.tsx` | iPhone dell'utente |
| 9. Le altre pagine ✓ (pubblicata) | Diario, Numeri, Altro, Aggiungi, Correggi, Vetrine, ingresso: stesse lastre di vetro, nessuna funzione cambiata. Vetrina d'apertura (ante) com'è | i `.css` delle pagine | prove complete, 390/1440, «meno movimento» |

**Scelte fatte strada facendo (17/12, «vai come un treno»):** «Aggiungi profumo» si apre dal «+» della Collezione e
resta anche in Altro; il giroscopio su iOS dal 30/12 non si chiede più (iOS non ricorda il
consenso tra un'apertura e l'altra). Tutte le tappe sono **pubblicate** (unione su `main` del 17/12, `28bf586`).

## Da provare dall'iPhone (l'utente)

- **Ora per ora** (pubblicata il 29/12, branch `ora-per-ora`): nella scheda, sopra la piramide, trascinare la fascia col dito
  (la pagina deve ancora scorrere in su e in giù), cambiare l'ora, e vedere se la stima somiglia a quello che senti.
- **Boutique rifinita e comandi nuovi** (pubblicata il 29/12, branch `boutique-rifinita`): in
  chiaro e in scuro. Collezione: la lente apre la tastiera, i filtri scelti in testa alla riga si tolgono con la ×,
  l'ordine si sceglie col menu dell'iPhone. Scheda: le quattro parti restano in cima scorrendo e non finiscono sotto l'ora
  del telefono; di lato si passa ancora al profumo dopo; menu «…» ▸ Condividi. Altro: tre gruppi e «‹ Altro» in ogni
  pagina. Consigliami: «Tutte» fermo a destra. Punteggio, dati e ponte non cambiano.

- **Ritocchi di leggibilità** (28/12, pubblicati, branch `ritocchi-leggibilita`): «Moderato» sta nel riquadro
  della scheda; in Consigliami «Lo metto oggi» si vede all'apertura, sotto il nome; etichette minuscole più grandi e più
  scure sulle lastre; le tacche di «Quanto ne resta» si prendono meglio col dito; via i testi superati («con la chiave», «in prova»).

- **Finito e «Ora ce l'ho in boccetta»** (19/12, pubblicato, unione `ef7c81c`): nella scheda di
  Black Afgano ▸ «L'ho finito»: in Collezione resta spento in fondo con «Finito», non compare più in Consigliami né nei
  consigli e nel foglio dei profumi di CheMetto. Poi, comprata la boccetta, «Ora ce l'ho in boccetta» ▸ 50 ml: passa tra
  le boccette, in cima («aggiunti di recente»), piena. Tocca il ponte: dopo l'unione `sincronizza` deve dare `ok`.

- **Apertura, il vetro si schiarisce** (18/12, al posto delle ante): aprendo l'app dalla schermata Home l'immagine
  d'avvio (lastra con la S incisa) deve passare senza scatti alla lastra smerigliata, che si schiarisce dal centro su
  Consigliami; lo stesso entrando dall'ingresso. In chiaro e in scuro (le immagini d'avvio si aggiornano solo
  reinstallando l'app sulla Home, se iOS tiene quelle vecchie).

- **Consigliami senza il voto di Fragrantica** (su `main` dal 27/12, unione `c980920`): le
  stelle non spostano più la classifica né compaiono tra i motivi, e giorno/sera pesa la metà. Contano stagione, meteo e
  occasione. Vale anche per CheMetto. Sito verificato, `sincronizza` ok.

- **Motore equilibrato di Consigliami** (su `main` dal 18/12, unione `173f3c3`): i profumi «da tutto
  l'anno» non perdono più sempre, i quasi pari ruotano ogni giorno e i cinque sono diversi tra
  loro, il tono della situazione (funerale e colloquio discreti, discoteca e festa con la scia, palestra fresca anche
  d'inverno). Da guardare: Consigliami in giorni diversi, «Dove vai?» Funerale/Palestra/Discoteca, e che CheMetto dia
  gli stessi consigli di Consigliami per la stessa situazione. Analisi e numeri nel doc «Consigliami: analisi delle
  occasioni». Dopo l'unione `azione=sincronizza` deve rispondere `ok` (tocca il ponte).

- **Boutique di vetro, tappa 1** (pubblicata il 17/12): Scheda e Consigliami hanno dietro la luce colorata del profumo; carte,
  lastre di Altro, cassetto dei filtri e avvisi sono di vetro smerigliato. In chiaro e in scuro, e fluide nello scorrere.
- **Consigliami, due righe in cima** (pubblicata il 18/12): Quando con «Altro giorno» (calendario del telefono) e Dove vai?
  con le situazioni di CheMetto; in CheMetto il profumo per riunione, matrimonio, festa, teatro… ora segue l'occasione
  giusta. `sincronizza` fatto dall'utente il 18/12.
- **Boutique di vetro, tappe 3–9** (pubblicata il 17/12): Consigliami apre col consiglio sul piedistallo di vetro (numero
  inciso) e «Perché proprio lui»; il vapore sale lento ai lati della boccetta e il dito lo smuove (fluido e batteria);
  il riflesso sul vetro dal 30/12 scorre da solo, senza più la richiesta del giroscopio (la boccetta resta
  ferma); nella scheda il dito di lato porta al profumo prima o dopo, tirata giù la scheda si chiude; accordi a ghiera,
  stagioni a fiale; il «+» d'ottone in Collezione apre Aggiungi profumo; la luce cambia tra mattina, pomeriggio, sera,
  notte e con la pioggia.
- **Boutique di vetro, tappa 2** (pubblicata il 17/12): l'app si apre su Consigliami; la barra è una capsula di vetro sospesa
  con Consigliami per primo, e non copre niente in fondo alle pagine; la Collezione si ritrova dalla barra; i link di
  CheMetto aprono ancora la scheda; un profumo toccato in Diario o Numeri porta ancora alla sua teca illuminata.

- **Come un'app** (30/11): due dita o doppio tocco non ingrandiscono; il tocco lungo su una boccetta non apre menu; nei campi di ricerca copia e incolla funzionano ancora.

- **La Collezione si apre con i più nuovi prima** (30/11): in cima Leo, poi gli ultimi arrivati; gli altri ordini si scelgono accanto al conto delle boccette.

- **Grafica meno piatta** (28/11): Collezione, Scheda, Consigliami, Numeri, Diario e Altro, in chiaro e in scuro
  (iPhone in modalità scura). Le mensole devono scorrere fluide anche con la grana della pietra; nella scheda le note
  con le icone, gli accordi colorati, il faretto azzurro, verde o caldo secondo il profumo. Dopo «Aggiorna» (versione
  nuova).
- **Correggi** (24/11): da una scheda ▸ «Correggi», cambia per esempio le stagioni ▸ «Salva le correzioni»: la scheda
  mostra «Corretto da te» e Consigliami usa i dati nuovi; in Altro ▸ Le vetrine, dall'account di un'altra persona, lo
  stesso profumo resta con i dati originali. Poi «Torna ai dati originali». Anche senza rete (parte al ritorno).
- **CheMetto ▸ profumi** (26/11): toccando un profumo (Oggi, Bacheca, proposte) si apre il foglio con i dati, senza
  uscire; «Apri in Sillage» porta alla scheda. Nel profilo di Andreea (partner) la sezione «Profumi» con i suoi 7; nel
  profilo di chi non è partner né ti segue, o non usa Sillage, la sezione non c'è.
- **Le vetrine degli altri** (24/11): toccando una riga si apre la scheda del profumo; «indietro» torna alla vetrina.

- **Aggiungi profumo con la cartolina nuova di Fragrantica** (26/12, pubblicato): accordi,
  stagioni, giorno, voto e note escono giusti, la boccetta è intera. Tarato su una sola cartolina: provarne altre, meglio
  una col nome lungo su due righe.
- **Vetrina di Andreea** (24/11): i 6 profumi con le foto. Fatenah ha dati fragili (5 voti, stagioni stimate): ora
  Andreea li può sistemare da sé con «Correggi», appena pubblicato.
- **CheMetto ▸ Oggi**: con il proprio account compare un profumo per ogni proposta; scegliendolo, «Oggi ho messo»
  arriva nel diario di Sillage. Con un account senza profumi o senza Sillage non deve vedersi niente di rotto o vuoto.
- **Sillage ▸ Altro ▸ Aggiungi profumo**: la piramide letta da una schermata di Fragrantica esce giusta.
- **Aggiungi profumo con Fragella** (17/12, branch `fragella-e-link`, dopo l'unione): Profumo nuovo ▸ scrivi il nome ▸
  Cerca ▸ tocca il profumo giusto: nome, marchio, concentrazione, piramide e foto arrivano da soli, accordi e stagioni
  in ambra (stime). Poi «Numeri esatti: aggiungi la cartolina»: le ambre spariscono e il nome resta quello giusto.
  La prima ricerca conferma anche che il segreto `FRAGELLA_CHIAVE` funziona.
- **Da CheMetto a Sillage** (20/11): nella Bacheca, sotto un outfit condiviso da oggi in poi, «Sillage ›» apre la
  scheda del profumo in Safari; senza accesso a Sillage in Safari si vede la scheda pubblica con «Entra», con l'accesso
  la propria scheda. Anche la «i» nel foglio dei profumi di Oggi. I profumi già in Bacheca prima restano senza link.

## Da fare (chiesti dall'utente il 17/11)

- **Le schermate della guida di «Aggiungi profumo»**: la guida è pubblicata (20/11), per ora solo testo. **Aspetta le
  schermate dell'utente** (scheda nell'app Fragrantica, dopo Condividi, foglio con «Salva immagine», la piramide), in
  `C:\Projects\Sillage\SchedeProfumiFragrantica\guida`: poi vanno rimpicciolite in `app/public/img/guida/` e messe nei
  passi (`img` in `PASSI_CARTOLINA` / `PASSI_PIRAMIDE` di `Aggiungi.tsx`).

## Da decidere

- Sul branch `riscrittura-react` c'è un commit mai unito (`efa3472`): toglie il service worker rimasto
  all'indirizzo di prova `/nuova/`. Serve solo se un telefono ha aperto quell'indirizzo.
- Branch vecchi del 5/11 mai uniti, con un commit ciascuno:
  - `no-zoom`: superato dal 30/11 (l'app nuova non si ingrandisce più, branch `come-un-app`); si può cancellare a mano.
  - `date-asad-angelsear`: **corrette nel database il 21/11** (Asad 5 settembre, ANGELSEAR 14 agosto, verificate nella
    storia del repo; `data/correzioni.json`). Il branch si può cancellare: va fatto a mano, il sistema blocca la
    cancellazione di un branch non unito.
- 78 branch già uniti in `main` cancellati da GitHub il 21/11 (l'elenco coi commit è nelle note della sessione).
- `cloudflare/workers-autoconfig`: branch automatico di Cloudflare di aprile, vuoto (tutto già in `main`); si può
  cancellare a mano.
- L'app di prima nella radice (`index.html`, `js/`, `css/`, `sw.js`): serve ai confronti automatici e per tornare
  indietro; quando non servirà più si può togliere.

## Idee per dopo (dette dall'utente)

- Leggere i numeri di Fragrantica dal **link** della pagina (il ponte la apre e prende forze degli accordi, voti per
  stagione ecc.), al posto della cartolina: da provare col ponte pubblicato, perché Fragrantica blocca spesso le
  richieste dai server (17/12). Parfumo come terza fonte: per ora no.

- Layering e consigli d'acquisto oggi sono solo di Danilo: «per ora; il resto lo valutiamo più avanti».
