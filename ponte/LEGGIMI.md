# Il ponte: Sillage sul database

`ponte.js` è un piccolo programma su Cloudflare (un Worker) con dietro un
database (Cloudflare D1). **Il database è l'originale di tutto**: catalogo dei
profumi, layering, consigli, note, diario e residuo. Il foglio Google
`sillage-profumi` ne è una **copia da guardare**, riscritta dal ponte dopo ogni
modifica: quello che cambi a mano nel foglio viene sovrascritto.

L'app parla con il ponte come parlava con il Web App di Apps Script: stesse
richieste, stesse risposte.

## Come si cambiano i dati

- **Diario e residuo**: dall'app, come sempre.
- **Catalogo** (profumi nuovi, correzioni, layering, consigli, note): li
  prepara Claude nel repo, in `data/aggiunte.json` e `data/correzioni.json`,
  nello stesso formato di sempre, e li applica al database con

  ```bash
  node ponte/applica.mjs --prova
  node ponte/applica.mjs
  ```

  Una riga che c'è già non viene duplicata; una correzione si applica solo se
  la cella contiene ancora il valore `da`. Rilanciare non fa danni. La chiave
  si prende da `SILLAGE_CHIAVE` o dal file `.dev.vars` nella cartella del repo
  (riga `SILLAGE_CHIAVE=...`, ignorato da git).
- Le correzioni valgono anche per i profumi che ha **solo un'altra persona** (per esempio Andreea): cambia la scheda
  comune, mai il possesso (ml, residuo, note personali), e si rifà la vista di chi ce l'ha (`correggiSchede`).
- **Senza il PC con la chiave**: GitHub ▸ Actions ▸ «Applica i dati» ▸ Run workflow (`.github/workflows/applica.yml`),
  sui dati di `main` e col segreto `SILLAGE_CHIAVE` della copia notturna. Parte solo a mano; di suo è una prova a
  vuoto, scrive solo scegliendo «scrivi».
- I decimali si scrivono semplici (`"3.78"`); l'apostrofo che serviva nel
  foglio (`"'3.78"`) viene tolto da solo.

## Come è fatto

Dalla tappa 2 degli account (ognuno con collezione e diario suoi) i dati stanno nelle **tabelle per
persona**. Per ora c'è una persona sola, `danilo`: la chiave, e chi legge senza chiave, vuol dire lui.

| tabella | cosa contiene |
|---|---|
| `persone` | chi usa Sillage: per ora solo `danilo` (curatore); `account` sarà l'id dell'account di CheMetto |
| `schede` | un profumo per riga, uguale per tutti: le colonne di Profumi che descrivono il profumo, in `dati` (JSON) |
| `possessi` | chi ha quale profumo: `tipo_possesso`, `formato_ml`, `num_flaconi`, `residuo_pct`, `note_personali`, `aggiunto`, `attivo`, `nuovo`, e `posto` (l'ordine delle righe nel catalogo) |
| `foto` | le foto dei profumi aggiunti dall'app (una riga per scheda: tipo e immagine in base64), servite da `GET /api/foto/<id>` |
| `ritocchi` | «Correggi»: le correzioni di una persona a una scheda (JSON colonna → valore, solo quelle diverse dall'anagrafica). Valgono solo nella sua vista |
| `foto_persona` | «Correggi»: la foto propria di una persona per una scheda, servita da `GET /api/foto/<persona>/<id>` |
| `voci` | il diario, con la colonna `persona` |
| `tab_persona` | Layering, Consigli e ConsigliVoci di ciascuno (la tab Note resta comune, in `tabelle`) |
| `stato` | `vista:<persona>` (il catalogo pronto per l'app), `ids:<persona>`, `colonne-profumi` (l'ordine delle colonne del foglio), la copia nel foglio |

Il ponte lavora ancora con le **tab del foglio**, con le stesse colonne: per leggere ricompone schede e
possessi di una persona nella tab Profumi; per scrivere (residuo, modifiche del catalogo) la divide di
nuovo. Ne ricava il JSON per l'app con le stesse regole di `apps-script/Codice.gs` e lo tiene pronto. Il
piano gratuito concede 50 operazioni per richiesta: una lettura ne usa due o tre, una scrittura meno di dieci.
Una scheda non si cancella mai (un'altra persona potrebbe averla); i possessi di una persona si riscrivono.

**Il passaggio** dalle tabelle di prima (`tabelle` con una riga per tab, `diario`) è fatto da solo, alla
prima richiesta dopo la pubblicazione della tappa 2: il ponte vede che manca `vista:danilo` e copia tutto,
diario compreso, in un colpo solo. Se arrivano più richieste insieme, solo la prima scrive. Lo fa solo il
ponte pubblicato (o quello locale delle prove): le anteprime dei branch usano lo stesso database, e
un'anteprima che lo facesse prima dell'unione lascerebbe indietro le scritture arrivate nel frattempo. Le tabelle di
prima restano com'erano in quel momento: `azione=confronta` (con la chiave) le confronta con le nuove,
e subito dopo il passaggio deve dire `identiche: true`; poi le differenze sono le scritture nuove.

La copia nel foglio passa dal Web App (`azione=specchio`, con la chiave): il
ponte manda tutte le tab, lo script le riscrive come testo semplice, con le
colonne dove sono. Se il foglio non risponde, il ponte riprova ogni 5 minuti;
una volta al giorno (verso le 3 UTC) la copia si rifà comunque.

### Gli account (tappa 3)

Si entra con l'account di **CheMetto** (Supabase Auth del progetto `cnjzhksnhkyezocjejyy`, `SUPABASE_URL` in
`wrangler.jsonc`): email e password, nell'app in Altro ▸ Impostazioni. Non serve usare CheMetto: è solo la
stessa «portineria». I dati di Sillage restano tutti qui, in D1.

- L'app manda il token dell'account nel corpo della richiesta (`accesso=…`), come la chiave. Il ponte ne
  controlla la firma con le **chiavi pubbliche** del progetto (`/auth/v1/.well-known/jwks.json`, ES256: nessun
  segreto da custodire), poi che non sia scaduto e che venga da quel progetto.
- Il token dice quale account è; a quale persona corrisponde lo dice `persone.account`. Un account non
  collegato non vede né scrive niente di nessuno (`chi.daCollegare`).
- **Collegare l'account a Danilo**: `azione=collega` con la chiave **e** l'accesso insieme (dall'app:
  Impostazioni ▸ «Collega l'account al mio diario», sul telefono che ha già la chiave). Così solo chi ha la
  chiave può dire «questo account sono io». `scollega=si` (solo la chiave) toglie il collegamento.
- Chi sei, per ogni richiesta: un accesso buono collegato → quella persona; altrimenti la chiave giusta →
  Danilo; niente → nessuno. Dalla tappa 5 l'app non chiede più la chiave (si entra con l'account e la
  vecchia chiave sparisce da sola dal telefono collegato): il ponte la accetta ancora perché è la **chiave
  di servizio** di Claude (`applica.mjs`, `confronta`, `riporta`), della copia notturna (che legge il diario
  di Danilo per `data/diario.enc`) e di `sincronizza`. `azione=leggi` lo dice all'app nel campo `chi`.
- Diario e residuo: con l'accesso o con la chiave. Catalogo (`modifica`), `sincronizza`, `importa`,
  `confronta`, `riporta`: **solo con la chiave**, sono lavori di Claude.
- Gli errori di chi non è riconosciuto cominciano con «chiave…» o «accesso…»: l'app tiene in coda le voci e
  riprova (per esempio dopo aver rinnovato un token scaduto).

### Le altre persone (tappa 4)

Registrazione libera, come CheMetto (scelta dell'utente).

- **Registrarsi**: `azione=registrati&nome=…` con un accesso buono che non è ancora nessuno → una persona
  nuova (`persone`, id `p` + 6 caratteri), col nome scelto (al più 30 caratteri) e la vetrina vuota. Una
  persona per account: rifarlo restituisce la stessa.
- **Il catalogo comune**: `azione=catalogo` → tutte le schede (id, marca, nome, concentrazione, famiglia,
  immagine, tre accordi, stagioni, voto), senza dire chi le ha. Serve essere qualcuno (accesso o chiave).
  Lo usa «Aggiungi profumo» per cercare per nome un profumo già schedato.
- **Aggiungere una scheda già in Sillage / «Togli dalla vetrina»**: `azione=possesso&op=aggiungi&id=…&tipo=full|campione[&ml=…]` aggiunge
  una scheda ai propri possessi (in fondo all'ordine, `aggiunto` = oggi); `op=togli` la mette `attivo=no` (le
  voci del diario che la nominano restano leggibili; aggiungerla di nuovo la riaccende). Nell'app «Togli dalla
  vetrina» sta in fondo alla scheda; per aggiungere l'app usa `azione=aggiungi` (sotto), che per una scheda già in
  Sillage fa lo stesso. La vista della persona si ricalcola subito.
- **Campione → boccetta** (19/12): `azione=possesso&op=boccetta&id=…&ml=…` (accesso o chiave) cambia il proprio possesso
  in `tipo_possesso=full`, `formato_ml` scelto, `residuo_pct=100`, `aggiunto` = oggi. Il diario non cambia.
- **Finito** (19/12): `residuo_pct = 0` («Finita»). Il ponte lo toglie dai consigli e dalla `vetrina` di
  `azione=consiglio` (CheMetto non lo propone e non lo mostra nel foglio dei profumi), da `azione=profumi` e dalle
  vetrine viste dagli altri (anche dal conto di `azione=vetrine`); resta nella vista della persona e nel diario, e
  «Oggi ho messo» lo nomina ancora. CheMetto non ha codice da cambiare.
- **Le vetrine degli altri** (decisione dell'utente: agli altri si mostra solo la collezione):
  `azione=vetrine` (chi c'è e quanti profumi ha) e `azione=vetrina&di=<persona>` (i suoi profumi, **senza**
  note personali e residuo; niente diario, layering né consigli; i dati comuni, mai i ritocchi di «Correggi»). Le
  vede solo chi è entrato. Nell'app ogni riga apre la scheda pubblica del profumo.
- Ognuno scrive solo sul suo: diario, residuo e possessi vanno sempre alla persona riconosciuta, mai a
  un'altra. Il foglio Google, `data/*.json` e `data/diario.enc` restano solo di Danilo; `GET /api` (senza
  account) resta la vetrina di Danilo, come prima, ma l'app non lo chiama più: chi non è entrato vede solo
  l'ingresso (`app/LEGGIMI.md`, «L'ingresso»). Lo usano gli strumenti di verifica (`--ponte`).
- Prova di isolamento obbligatoria a ogni cambio: `app/strumenti/prova-persone.mjs` (oltre 100 controlli).

### Correggi (ognuno per sé)

Scelta dell'utente (24/11): chiunque può correggere un profumo **della sua vetrina**, e la correzione vale **solo per lui**.
**`azione=correggi&id=…`** con l'accesso (o la chiave, per Danilo), `dati` = JSON:
`{ scheda: {colonna: valore}, possesso: {tipo, ml, note}, foto: {tipo, dati}, originale: true }`, tutto facoltativo.
- Le colonne della scheda (quelle di «Aggiungi profumo»; mai `id`, `img` o quelle del possesso) vanno in `ritocchi`,
  **solo se diverse** dall'anagrafica comune: `schede` non cambia mai. La foto va in `foto_persona` e il ritocco
  `img` punta lì. Boccetta o campione, ml e note personali vanno nel suo `possessi` (solo i campi mandati).
- `originale: true` («Torna ai dati originali») toglie prima ritocchi e foto; boccetta, ml e note restano.
  Rimandarla uguale dà lo stesso risultato: la coda dell'app la può reinviare.
- Dove valgono: nella **vista** della persona (`vista()` mette i ritocchi sopra le sue righe e dice all'app `corretto`:
  le colonne cambiate), quindi nell'app, in Consigliami, Numeri e nei suoi consigli in CheMetto. **Non** valgono nella
  scheda pubblica, nelle vetrine viste dagli altri, in `azione=profumi`, nella copia nel foglio né in `azione=modifica`
  (`leggiTabsPersona` tiene i ritocchi fuori dalle tab). `data/*.json` è la vista di Danilo (`GET /api`): ha i suoi ritocchi.
- Rifiuta un profumo che non è nella propria vetrina. Prova: `app/strumenti/prova-persone.mjs`.

### CheMetto: la vetrina di una persona

Scelta dell'utente (24/11): in CheMetto, nel profilo di una persona, la sezione «Profumi», per il **partner e chi la
segue**. **`azione=profumi&account=<uuid CheMetto>&accesso=<token di chi guarda>`**: se chi guarda non è la persona,
il ponte chiede a CheMetto `puo_vedere_profumi(p_persona)` col token di chi guarda (migrazione di CheMetto).
Risponde `{ok, nome, profumi: [{id, marca, nome, conc, campione, img}]}` con i dati comuni (mai note, residuo,
ritocchi), oppure `{nessuno: true, motivo}`: `"non-permesso"`, `"non-in-sillage"`, o come per il consiglio
`"senza-accesso"`, `"accesso-scaduto"` (CheMetto rinnova il token e riprova), `"accesso-non-valido"`; `{errore}` solo se
CheMetto non risponde. Toccando un profumo CheMetto apre il suo foglio con `azione=scheda`. Prova:
`app/strumenti/prova-persone.mjs` (il Supabase finto dice sì solo alle coppie segnate con `POST /prove/permetti`).

### Aggiungi profumo

Scelte dell'utente: chi aggiunge un profumo lo mette **nella sua vetrina** e la scheda va **subito nell'anagrafica
comune** (senza approvazione); mai nella vetrina degli altri.

- **`azione=aggiungi`** (accesso o chiave), `dati` = JSON `{cliente, scheda, possesso, foto}`:
  - `scheda`: colonne del foglio (`marchio`, `profumo`, `concentrazione`, `accordi` «a|b», `accordi_forza`,
    `inverno`…`autunno`, `giorno_pct`, `rating`, `voti`, `longevita_h`, `sillage`, `piramide`, le occasioni «si/no»,
    `stagione`, `momento`, `colore`, `fragrantica`…). Passano solo le colonne che il catalogo ha (non `id`, `img` e
    quelle del possesso); servono almeno marchio e nome. Le vuote restano vuote: un profumo senza stagioni ha
    `stagioni: null` nell'app e Consigliami lo salta.
  - **se la scheda c'è già** (stesso numero di profumo nel link Fragrantica, in qualunque lingua del sito, oppure
    stessi marchio, nome e concentrazione) non se ne fa un'altra: si aggiunge il possesso a quella (come
    `azione=possesso`), con le note. Risponde `{ok, id, esistente: true, giaInVetrina}`.
  - **se è nuova**: l'id lo dà il ponte (il più alto + 1, riprova se due aggiunte arrivano insieme); il possesso va
    in fondo alla vetrina di chi aggiunge con `aggiunto` = oggi e `nuovo` = si. Risponde `{ok, id, nuovo: true}`.
  - `possesso`: `{tipo: "full"|"campione", ml, note}`.
  - **Per un'altra persona** (`per=<persona>`, solo con la chiave di servizio): Claude aggiunge il profumo nella vetrina
    di quella persona quando l'utente lo chiede (per esempio dalle cartoline salvate per lei). La scheda va nell'anagrafica
    comune come sempre; il possesso a quella persona, mai a Danilo. Con l'accesso di un account `per` non conta: ognuno
    aggiunge solo a sé. Prova: `app/strumenti/prova-persone.mjs`.
  - `foto` (facoltativa): `{tipo: "image/webp"|"image/png"|"image/jpeg", dati: base64}`, al più ~1 MB; va nella
    tabella **`foto`** (una riga per scheda, base64) e la colonna `img` diventa `api/foto/<id>.<ext>?v=<ora>`.
    Le 41 foto di prima restano in `app/public/img/`.
  - `cliente`: un codice fatto dall'app; la stessa aggiunta arrivata due volte (la coda senza rete che ritenta)
    risponde `{ok, gia: true, id}` con lo stesso id (`stato.aggiunta:<cliente>`).
- **`GET /api/foto/<id>.<ext>`**: la foto, con `Cache-Control: immutable` e CORS aperto (la usa anche l'app su
  GitHub Pages, che chiede la foto all'indirizzo del ponte).
- **Le scritte della cartolina e della piramide il ponte non le legge**: le legge il telefono, gratis, con Tesseract
  (`app/src/cartolina/lettore.ts`, `app/LEGGIMI.md`). Il 2026-11-17 è stata tolta `azione=leggi-cartolina` (che le
  mandava a Claude Haiku): niente AI a pagamento e niente segreto `ANTHROPIC_API_KEY`.
- Prova: `app/strumenti/prova-aggiungi.mjs` sul ponte locale (sotto, «Provarlo in locale»).
- **Fragella** (17/12): **`azione=cerca-fuori&q=…`** (accesso o chiave, almeno tre lettere) cerca su
  `api.fragella.com/api/v1/fragrances` con la chiave del segreto **`FRAGELLA_CHIAVE`** (Cloudflare ▸ sillage ▸
  Settings ▸ Variables and secrets, tipo Secret; messo dall'utente il 17/12; mai nell'app o nel repo). Risponde
  `{ok, risultati}` (al più 6, candele e simili tolte) già ridotti a quello che serve al modulo (`sintesiFragella`);
  la stessa ricerca resta 30 giorni in `stato` (`fragella:<testo>`) e non si ripaga (`dallaMemoria: true`). Senza
  segreto `{errore, spenta: true}`; ricerche del mese finite (429) `{errore, finite: true}`. Piano gratuito: 20
  richieste al mese (poi 12 $/mese per 5.000, o 0,005 $ a richiesta + 2 $/mese). **`azione=foto-fuori&url=…`**:
  la foto di Fragella passata dal ponte, solo da `https://cdn.fragella.com/`. Per le prove `FRAGELLA_URL` e
  `FRAGELLA_FOTO` puntano al Fragella finto. Prova: `app/strumenti/prova-fragella.mjs`.

### La descrizione artistica

Scelta dell'utente (28/12): un testo breve «da recensione», che racconta il profumo con un'immagine («sembra una pozione erbacea
di una strega»), diverso da `descrizione` (il racconto coi dati). Colonna **`artistica`** della scheda, comune a tutti.

- I primi 52 li ha scritti Claude (`data/correzioni.json`). Uno che non piace si riscrive lì, come ogni correzione.
- I **profumi nuovi** li scrive l'**AI gratuita di Cloudflare** (scelta dell'utente, 28/12): Workers AI, binding `AI` in
  `wrangler.jsonc`, nessuna chiave; 10.000 neuroni al giorno gratis, circa 6 a testo (misurati il 28/12 da un'anteprima, 1-2 secondi l'uno). Il ragionamento del modello è spento (`PARAMETRI`): acceso, l'anteprima non rispondeva in tempo. Sul piano
  gratuito, finiti quelli, la chiamata dà errore e non si paga. Modello, regole ed esempi in `ponte/artistica.js`:
  al modello vanno solo famiglia, accordi e piramide, mai chi lo ha.
- Quando: subito dopo «Aggiungi profumo» (in sottofondo) e nel giro ogni 5 minuti, uno per volta (`scriviArtistica`). Mai sopra
  un testo che c'è già; se il testo non passa il controllo (`testoDa`) si riprova ogni 6 ore, al più 5 volte
  (`stato`, `artistica:<id>`). Finché la colonna non esiste non parte: prima vanno applicati i testi di Claude.
- Prova: `app/strumenti/prova-artistica.mjs`, con un'AI finta (`AI_FINTA`). La qualità dell'AI vera si vede solo dal ponte pubblicato.

### La scheda pubblica (il link da CheMetto)

Scelta dell'utente (17/11): chi vede in CheMetto il profumo di qualcuno (Bacheca, Oggi, i consigli) può aprirlo in Sillage,
anche senza account. **`azione=scheda&id=…`**, senza credenziali: la scheda di quel profumo dall'anagrafica comune
(`schede`), nella stessa forma dei profumi di `leggi`, **senza** le colonne del possesso (tipo, formato, flaconi, residuo,
note personali, aggiunto, attivo, nuovo): non dice chi lo ha. Un numero che non c'è: `{errore: "profumo sconosciuto: …"}`;
uno non valido: `{errore: "richiesta non valida"}`. La usa la pagina `#/p/<id>` dell'app (`app/LEGGIMI.md`). Prova:
`app/strumenti/prova-persone.mjs`.

### CheMetto: il profumo per l'outfit

Scelte dell'utente: in CheMetto, accanto all'outfit del giorno, il profumo consigliato da Sillage; sceglierlo lo scrive
nel diario di Sillage («Oggi ho messo»). **CheMetto non deve dipendere da Sillage**: chi non c'è non vede niente.
**Comanda il punteggio di Sillage**; l'outfit conta solo a pari merito.

**Motore equilibrato** (18/12, `app/LEGGIMI.md`, «Consigliami e il meteo»): la `situazione` porta il suo tono
(sobrio, energico, sport; con solo `occasione=palestra`, sport) e i consigli sono i cinque del giorno di Consigliami
(`delGiorno`, stesso seme: lo stesso giorno e la stessa situazione danno gli stessi consigli nelle due app). Il pari
merito con l'outfit e `VARIA` guardano il punteggio del giorno (`r`). Con tono sobrio un profumo molto vistoso non è valido.

- **`azione=consiglio`** con l'accesso dell'account (lo stesso di CheMetto). Campi: `situazione` (quella di «Dove
  vai?» di CheMetto: `lavoro`, `aperitivo`…; oppure `occasione` e `momento` di Sillage), `quando` (`oggi`|`domani`),
  `fuso` (minuti da UTC del telefono), `lat` e `lon` (facoltativi, per il meteo), `colori` (i colori dei capi,
  `#rrggbb` separati da virgole), `outfit` (ripetuto: i colori di ogni proposta di Oggi, nell'ordine delle carte).
- Chi non è una persona di Sillage riceve **`{nessuno: true, motivo}`**, non un errore. `motivo`: `non-in-sillage`
  (token buono, account solo di CheMetto: l'unico da ricordare per il giorno), `senza-accesso`, `accesso-scaduto`
  (da rinnovare e riprovare), `accesso-non-valido`, `accesso-non-verificabile` (chiavi di Supabase irraggiungibili un
  istante): questi ultimi sono di passaggio. Chi non ha profumi riceve `consigli: []`.
- Risponde `{ok, occasione, momento, data, meteo, consigli, perOutfit, senzaFiltri, vetrina, oggiHoMesso}`: **da uno a cinque consigli**
  (segnalazione #24 di CheMetto, 21/11; prima erano sempre i primi tre): il primo di Sillage sempre, gli altri solo se
  **validi** (`Candidato.valido` di `app/src/consiglio.ts`: punteggio sopra zero, non fuori stagione, in ufficio non da
  «1 spray sotto i vestiti», non un denso col caldo umido; il punteggio non cambia). Nelle occasioni comuni sono cinque,
  in palestra, d'autunno, anche uno solo. Per ognuno id, marca,
  nome, foto con l'indirizzo intero, `pro`, `contro`, `abbinamento` = la frase sull'outfit o null, `punteggio`; tutta la
  vetrina della persona (per «Un altro») e l'ultima voce di oggi del suo diario. Solo i dati di chi chiede.
- **Il profumo di ogni proposta** (richiesta dell'utente: il profumo come accessorio di ogni proposta di Oggi, prima di
  scegliere l'outfit): per ogni campo `outfit`, `perOutfit` = `[{id, abbinamento}]` nello stesso ordine. L'`id` è sempre
  uno dei `consigli` mandati: «le prime alternative valide per giornata/occasione e poi proprio come ultima cosa, outfit».
  Il primo di Sillage cede il posto solo a uno degli altri che si abbina chiaramente meglio ai colori della proposta;
  la prima proposta neutra (grigi, nessun colore) ha sempre il primo. Senza campi `outfit`, `perOutfit: []`.
- **Meno ripetitive** (richiesta dell'utente del 30/11): se una proposta prenderebbe un profumo già dato a una proposta
  prima, prende il primo consiglio valido non ancora dato con un punteggio a meno di `VARIA` (0,5) dal migliore; se non
  c'è, si ripete. La prima proposta ha sempre il suo.
- **L'alternativa «Senza filtri»** (scelta dell'utente del 30/11): ogni voce di `perOutfit` ha anche `alternativa`, l'id
  del migliore di stagione che **non guarda occasione, ufficio e giorno/sera** (ma resta di stagione e col meteo:
  `senzaFiltri` di `app/src/consiglio.ts`), diverso dal profumo di quella proposta; `null` se non ce n'è. I dati per
  mostrarla stanno in **`senzaFiltri`**: al più tre (`QUANTI_SENZA_FILTRI`), mai il primo consiglio, nella forma dei
  `consigli` (id, marca, nome, foto, `pro`, `contro` che dicono che cosa non torna con l'occasione, `punteggio`).
  Sceglierla in CheMetto scrive «Oggi ho messo» come per il profumo principale.
- **Il punteggio** è `candidati` di `app/src/consiglio.ts`, lo stesso di Consigliami (`ponte/outfit.ts`, impacchettato da
  Cloudflare). Le situazioni di CheMetto diventano occasioni di Sillage con un solo elenco, quello di «Dove vai?» in Consigliami
  (`app/src/situazioni.ts`, le 29 situazioni di CheMetto più «In casa» e «Festività»; `DA_CHEMETTO` ne è la forma per il
  ponte. Dal 18/12: lavoro, riunione, conferenza, colloquio → ufficio; elegante, cerimonie, teatro, cena elegante e cena
  di lavoro → formale; ristorante e appuntamento → appuntamento; compleanno, festa, discoteca → festività; sport e
  trekking → palestra; il resto → quotidiano); di sera
  si parte dalle 19, oggi prima delle 8 si parte dalle 8 (`inizioOggi`: dopo mezzanotte è la giornata che comincia, 30/12), domani all'ora dell'occasione, come in Consigliami. Il meteo lo prende il ponte da Open-Meteo
  (al più 1,5 secondi, se no vale il calendario).
- **L'abbinamento**: i colori dei capi diventano toni (scuri e caldi, scuri, chiari e caldi, pastello, chiari,
  verdi, blu, caldi; i grigi di mezzo non contano) e i toni gli accordi che vanno d'accordo (`AFFINI`). Dentro un
  gruppo di profumi a meno di 0,25 punti dal primo del gruppo passa avanti chi si abbina chiaramente meglio; oltre,
  mai. Senza colori la classifica è quella di Consigliami: lo controlla `app/strumenti/prova-outfit.mjs`, con quanti
  consigli partono (il primo, poi solo i validi, al più cinque) e la palestra d'autunno con un solo valido.
- **«Oggi ho messo»**: CheMetto lo scrive con `azione=diario&op=metti` (accesso, `data` di oggi, `t`, `occasione` e
  `momento` della risposta) e `da=chemetto`; cambiare idea = `op=togli` di quella voce e una nuova. Il resto del
  diario resta privato.
- **«Oggi ho messo» dall'app di Sillage** (richiesta dell'utente: deve arrivare nella Bacheca di CheMetto senza
  riaprire CheMetto): dopo ogni `azione=diario` `op=metti|togli` fatta **con l'account** e **senza** `da=chemetto`, il
  ponte prende l'ultima voce di quel giorno e chiama in CheMetto `rpc/segna_profumo` (`p_giorno`, `p_marca`, `p_nome`,
  `p_img` solo se `https://`, e `p_id`, il numero in Sillage: dalla migrazione 070 di CheMetto la riga del profumo nella
  Bacheca porta alla scheda pubblica `#/p/<id>`; la 070 va pubblicata **prima** di questo ponte) oppure `rpc/togli_profumo` (`p_giorno`) se non ne resta nessuna. Col token della persona e
  la chiave pubblica di CheMetto (`CHEMETTO_CHIAVE_PUBBLICA` in `wrangler.jsonc`, la stessa di `app/src/accesso.ts`);
  solo per ieri, oggi e domani (UTC); dopo aver risposto (`waitUntil`), e un errore finisce solo nel registro del
  Worker: CheMetto non è mai un requisito di Sillage. Le funzioni stanno nella migrazione 066 di CheMetto: finché
  non c'è, le chiamate rispondono errore, ed è normale. Con la sola chiave di servizio non si chiama niente.
- L'ora: il Worker vive in UTC, quindi il ponte «sposta» l'orologio all'ora del telefono (commento in `outfit.ts`).

## Indirizzi

`https://sillage.danilo-moro96.workers.dev/api`

| richiesta | cosa fa |
|---|---|
| `GET /api` | tutto, senza il diario |
| `POST /api?azione=leggi` | tutto, diario compreso, con la chiave o l'accesso; `chi` dice chi ha riconosciuto |
| `POST /api?azione=diario&op=metti\|togli\|nota&…` | il diario, con la chiave o l'accesso |
| `POST /api?azione=residuo&id=…&valore=…` | il residuo, con la chiave o l'accesso |
| `POST /api?azione=collega` (`scollega=si` per togliere) | collega l'account dell'accesso a Danilo, con la chiave |
| `POST /api?azione=registrati&nome=…` | un account nuovo diventa una persona con la vetrina vuota, con l'accesso |
| `POST /api?azione=catalogo` | tutte le schede (per «Aggiungi profumo»), con l'accesso o la chiave |
| `POST /api?azione=possesso&op=aggiungi\|togli\|boccetta&id=…` (`tipo`, `ml`) | aggiunge una scheda già in Sillage, la toglie («Togli dalla vetrina») dalla propria vetrina, o fa di un campione una boccetta (`ml`) |
| `POST /api?azione=aggiungi` (`dati` = JSON) | un profumo: scheda comune (nuova o già in Sillage) + nella propria vetrina; con la chiave e `per=<persona>`, nella vetrina di quella persona |
| `GET /api/foto/<id>.<ext>` | la foto di un profumo aggiunto dall'app (`/api/foto/<persona>/<id>.<ext>`: la foto di «Correggi») |
| `POST /api?azione=correggi&id=…` (`dati` = JSON) | «Correggi»: le correzioni di un proprio profumo, solo per sé |
| `POST /api?azione=profumi&account=…` | per CheMetto: la vetrina di un account, a sé, al partner e a chi lo segue (con l'accesso di chi guarda) |
| `POST /api?azione=consiglio` (`situazione`, `quando`, `fuso`, `lat`, `lon`, `colori`) | il profumo per l'outfit di CheMetto e «Oggi ho messo», con l'accesso; `nessuno` per chi non è in Sillage |
| `POST /api?azione=scheda&id=…` | la scheda pubblica di un profumo, **senza account** (il link da CheMetto): solo i dati comuni |
| `POST /api?azione=vetrine` · `azione=vetrina&di=…` | chi c'è in Sillage · la sua collezione senza dati privati, per chi è entrato |
| `POST /api?azione=modifica` (`dati` = `{aggiunte, correzioni}`, `prova=1` per provare) | il catalogo, con la chiave |
| `POST /api?azione=sincronizza` | riscrive subito la copia nel foglio, con la chiave |
| `POST /api?azione=importa&conferma=si` | ricopia il catalogo **dal** foglio: solo per rimediare, con la chiave |
| `POST /api?azione=confronta` | le tabelle per persona danno lo stesso di quelle di prima?, con la chiave |
| `POST /api?azione=riporta&conferma=si` | riscrive le tabelle di prima con quelle per persona (per tornare indietro), con la chiave |
| `GET /api?stato=1` | quanti profumi, ultima copia nel foglio, se una copia è in attesa, da quando ci sono le tabelle per persona |

La chiave (`chiave=…`) e l'accesso (`accesso=…`) viaggiano nel corpo della richiesta, mai nell'indirizzo.

## Messa in opera

- Il database `sillage` l'ha creato Cloudflare alla prima pubblicazione. Le
  tabelle le crea il ponte; la prima volta che parte senza catalogo lo copia
  dal foglio da solo (`azione=grezzo` del Web App) e lo dà a `danilo`.
- La chiave di Sillage sta nel Worker come **Secret**: Cloudflare ▸ Workers ▸
  sillage ▸ Settings ▸ **Variables and Secrets** (il riquadro in cima, *non*
  quello dentro Builds) ▸ Add ▸ tipo *Secret*, nome `SILLAGE_CHIAVE`.
- Ogni unione su `main` ripubblica il ponte da sola, insieme all'app (`sito/`, costruita da `wrangler.jsonc`). Dopo, un controllo:
  `azione=sincronizza` con la chiave deve rispondere `ok`.

## Per tornare indietro

Il foglio ha sempre tutto, perché ogni modifica gli viene copiata. Prima di
tornare indietro: `GET /api?stato=1` deve dire `copiaInAttesa: false`.

- **Dalle tabelle per persona** (tappa 2) **alle tabelle di prima**: prima `azione=riporta&conferma=si`
  con la chiave (riscrive `tabelle` e `diario` con tutto quello che c'è nelle nuove, poi le confronta:
  deve dire `identiche: true`), poi annullare l'unione della tappa 2. Il ponte di prima riparte senza
  perdere niente; provato in locale.
- **Tappa 5** (la chiave fuori dall'app): annullare l'unione. Un telefono a cui l'app ha già tolto la
  chiave continua a funzionare con l'account; per rimetterla serve l'app di prima della tappa 5.
- **Tappa 4** (le altre persone): annullare l'unione. Le persone registrate e i loro possessi restano nel
  database, inutilizzati; Danilo e le copie non cambiano.
- **Tappa 3** (gli account): annullare l'unione. La chiave ha sempre continuato a funzionare, quindi l'app
  di prima riparte da sola; `persone.account` resta scritto ma nessuno lo usa.
- **Tappa 1**: annullare il commit; le tabelle nuove restano nel database, inutilizzate.

- **Al foglio come originale del catalogo** (diario e residuo restano al
  database): annullare il commit che ha portato questa versione del ponte.
- **Al foglio per tutto, senza ponte**: in più, in `js/dati.js`
  `ORIGINE_DATI.appsScript` torna all'URL `.../exec` del Web App, e la copia
  notturna torna a leggere da lì.

## Provarlo in locale

```bash
npx wrangler@4 dev --local --test-scheduled --var FOGLIO_URL:http://127.0.0.1:8899/exec --var SILLAGE_CHIAVE:prova
```

(`--local` serve da quando c'è il binding `AI`: senza, wrangler vuole l'accesso a Cloudflare), con un Web App finto su 8899 che risponde a `grezzo` e `specchio` (nessuna
scrittura arriva al foglio vero): `node app/strumenti/foglio-finto.mjs`. Per provare gli account senza
toccare il progetto Supabase vero: un Supabase finto che dà le sue chiavi pubbliche e i suoi token, e
`--var SUPABASE_URL:http://127.0.0.1:8898` (vedi `app/LEGGIMI.md`, «Prove»).

**Fragella** in locale: `node app/strumenti/fragella-finto.mjs` e il ponte con `--var FRAGELLA_CHIAVE:prova-fragella
--var FRAGELLA_URL:http://127.0.0.1:8897/api/v1 --var FRAGELLA_FOTO:http://127.0.0.1:8897/cdn/`, poi
`node app/strumenti/prova-fragella.mjs` (dalla cartella `app/`).

**Aggiungi profumo** in locale: `node app/strumenti/prova-aggiungi.mjs` (con
`PONTE_LOCALE=http://127.0.0.1:8788/api` davanti se il ponte locale gira su un'altra porta, con `--port 8788`).
Meglio su un database locale a parte: `--persist-to <cartella temporanea>`.

`wrangler dev` (come ogni pubblicazione) prima costruisce l'app in `sito/` e la serve alla radice: la prima
volta installa i pacchetti di `app/`. Attenzione: costruita così l'app parla col ponte **pubblicato**; per farle
usare il ponte locale va lanciato con `VITE_PONTE=http://127.0.0.1:8787/api` davanti (vedi `app/LEGGIMI.md`). `curl "http://127.0.0.1:8787/__scheduled?cron=*/5+*+*+*+*"`
lancia un giro. Il database locale sta in `.wrangler/` (fuori da git).
