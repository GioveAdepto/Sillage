# Sillage: regole per Claude Code

Vetrina personale di profumi di Danilo (41 profumi), usata soprattutto da iPhone come app installata,
anche senza rete: un'app in React + TypeScript nella cartella `app/`. Repo pubblico GioveAdepto/Sillage. Rispondi in italiano semplice: l'utente non è un
programmatore di mestiere e vuole risposte brevi con una raccomandazione chiara.

## Quale .md aprire

Questo file si carica a ogni sessione: resta corto. I dettagli stanno qui, da aprire solo quando servono.

| argomento | file |
|---|---|
| **a che punto siamo**: fatto, da provare, decisioni aperte | `LAVORI.md` |
| struttura dei file, provarla in locale, pubblicazione | `README.md` |
| l'app: avvio, pagine, regole portate, prove | `app/LEGGIMI.md` |
| storia del passaggio dall'app di prima, inventario, ritorno | `app/STORIA.md` (solo se serve) |
| stile Boutique (chiaro e scuro): colori, caratteri, componenti, movimento | `DESIGN.md` |
| database, ponte, indirizzi `/api`, come applicare modifiche, tornare indietro | `ponte/LEGGIMI.md` |
| foglio Google, Apps Script, chiave, diario cifrato (storia e via di ritorno) | `apps-script/LEGGIMI.md` |

A ogni modifica aggiorna, nello stesso commit, il `.md` che la descrive. Se un `.md` dice una cosa non
più vera, correggila subito.

## Com'è fatto, in breve

- **L'app** sta in `app/`: React + TypeScript + Vite, installabile (vite-plugin-pwa), pagine con indirizzo
  a cancelletto (`#/profumo/24`), stile Boutique chiaro e scuro. Si costruisce alla pubblicazione: non c'è
  più nessun `?v=` da alzare.
- **L'app di prima** (`index.html`, `js/`, `css/`, `sw.js` nella radice) non è più pubblicata: resta come
  riferimento dei confronti automatici e per tornare indietro. Non modificarla.
- **Pubblicazione** da `main`, su due indirizzi con la stessa app: Cloudflare Workers Builds
  (`wrangler.jsonc` costruisce `app/` in `sito/`; sotto `/api` c'è il ponte) e GitHub Pages
  (`.github/workflows/pagine.yml`).
- **Dati**: l'originale è il **database Cloudflare D1** dietro il ponte `ponte/ponte.js`
  (`https://sillage.danilo-moro96.workers.dev/api`). Il foglio Google `sillage-profumi` è una copia
  riscritta dal ponte; `data/*.json` è la copia notturna; `data/diario.enc` il diario cifrato.
- **Gli account**: quelli di CheMetto (Supabase Auth), registrazione libera; ognuno ha collezione e diario suoi
  in D1, degli altri si vede solo la collezione. Dettagli in `ponte/LEGGIMI.md`.
- **L'ingresso**: chi apre Sillage senza account vede solo la lastra smerigliata dell'apertura con «Entra con il tuo account di
  CheMetto» (e «Registrati»), nessuna collezione. Unica eccezione la **scheda pubblica** `#/p/<id>` (il link da
  CheMetto): i dati comuni di un profumo, mai di chi è. Dettagli in `app/LEGGIMI.md`.
- **CheMetto**: per ogni proposta della pagina Oggi un profumo consigliato dal ponte (`azione=consiglio`, campo
  `perOutfit`; stesso punteggio di Consigliami, l'outfit conta solo a pari merito); sceglierlo scrive «Oggi ho messo»
  nel diario di Sillage, e «Oggi ho messo» segnato in Sillage arriva nella Bacheca di CheMetto. Chi non ha Sillage o
  non ha profumi non vede niente. Dettagli in `ponte/LEGGIMI.md`.
- **Correggi** (dalla scheda): ognuno corregge i propri profumi **solo per sé** (ritocchi accanto al possesso, mai
  nell'anagrafica comune, nel foglio o nelle vetrine viste dagli altri). Dettagli in `ponte/LEGGIMI.md`.
- **Aggiungi profumo** (dal «+» d'ottone della Collezione o da Altro): si aggiunge solo da lì. Scheda nell'anagrafica comune + profumo nella vetrina di chi
  aggiunge; prima si cerca su Fragella (ponte, segreto `FRAGELLA_CHIAVE`: nome, marchio, piramide, foto; il resto stime),
  poi i numeri dalle immagini di Fragrantica (una schermata di tutta la pagina, più schermate, o la cartolina), di cui il
  telefono misura le barre e legge le scritte (Tesseract, gratis, scaricato al primo uso; niente AI a pagamento: scelta
  dell'utente). La scia vale solo dai voti (barra più lunga), mai dalla cartolina; senza voti è «da verificare». Dettagli in `app/LEGGIMI.md` e `ponte/LEGGIMI.md`.
- **Descrizione artistica** (campo `artistica`, in cima ai dati della scheda): un'immagine da recensione. Quelle dei primi 52
  le ha scritte Claude; per i profumi nuovi l'AI gratuita di Cloudflare (Workers AI, senza chiavi). Dettagli in `ponte/LEGGIMI.md`.
- **La chiave di Sillage** è ormai solo di servizio (l'app non la chiede più): modifiche al catalogo, copia
  notturna, `sincronizza`, e per Claude «sei Danilo». In locale sta in `C:\Projects\Sillage\.dev.vars`
  (ignorato da git). Mai nel repo, nelle risposte o negli indirizzi.
- **Controlli**: `.github/workflows/prova.yml` costruisce l'app, la confronta con quella di prima (punteggio di
  Consigliami, numeri, filtri, coda del diario) e la percorre in un browser con un ponte finto.

## Cambiare i dati del catalogo

Voci in `data/aggiunte.json` e `data/correzioni.json` (nomi di colonna del foglio), poi
`node ponte/applica.mjs --prova` e `node ponte/applica.mjs`: lo lancio io, non l'utente.
I dati vengono dalle schede Fragrantica e devono essere precisissimi: l'utente salva le schermate in
`C:\Projects\Sillage\SchedeProfumiFragrantica` (fuori da git) e le barre si misurano al pixel.
Diario e residuo li scrive solo l'app. Il codice Apps Script lo aggiorna solo l'utente a mano: evitalo.
**Ogni profumo aggiunto o corretto**: segui la skill `profumo-nuovo` (`.claude/skills/`), che dice anche cosa
sistemare dopo (consigli d'acquisto, layering, testi, prove).

## Regole dell'app (scelte dell'utente)

- Consigliami: prima la stagione (voti per stagione di Fragrantica, calendario e meteo orario
  Open-Meteo), poi l'occasione, poi, poco, giorno/sera. Diario, voti personali e voto in stelle
  di Fragrantica (dal 27/12) non entrano nel punteggio.
  Dal 18/12 il «motore equilibrato» (tono della situazione, quasi pari a rotazione con la data, cinque diversi):
  `app/LEGGIMI.md`. Ogni modifica al punteggio si verifica con un prima/dopo (`motore-equilibrato.mjs`).
- Saltando a un profumo da un'altra sezione, la scheda resta chiusa, ancorata e illuminata.
- Nessuna memoria di stato tra un'apertura e l'altra; niente promemoria; il residuo si sceglie a mano;
  niente campo «stato» sui profumi (rifiutato).
- Deve funzionare da iPhone come app installata, anche senza rete (cache, coda locale delle scritture).
- Le rifiniture (il vetro che si schiarisce all'apertura, boccetta che vola sul piedistallo e si guarda da vicino, View
  Transitions, tilt) non si rompono.
- Le prove non scrivono mai nel database vero: ponte locale o finto (`app/LEGGIMI.md`, «Prove»).

## Come si lavora

Una sola chat di coordinamento: pianifica, apre sotto-sessioni per i pezzi indipendenti, controlla i risultati,
chiede le decisioni all'utente e tiene aggiornato `LAVORI.md`. I brief delle sotto-sessioni sono brevi e rimandano
ai `.md` invece di ripetere il contesto. Per le scelte che toccano come l'utente usa l'app: prima chiedere che
esperienza vuole, poi proporre. Le prove dal telefono le fa l'utente: segnalale in `LAVORI.md` finché non le conferma.

## Git

- Branch con un nome italiano chiaro (`chiave-del-diario`, `database-d1`), mai `claude/...`: dal worktree
  `git push origin HEAD:refs/heads/<nome>`. Committa e pusha il branch senza chiedere.
- Unisci su `main` solo con il via libera dell'utente in quella conversazione (senza, il push su `main`
  viene bloccato), con `--no-ff` e un messaggio da file (`git merge -F file`) che dica cosa cambia per chi
  usa l'app. Dopo, verifica il sito pubblicato. `gh secret set` lo fa l'utente.
- Dopo ogni pubblicazione che tocca il ponte: `azione=sincronizza` con la chiave deve rispondere `ok`.
