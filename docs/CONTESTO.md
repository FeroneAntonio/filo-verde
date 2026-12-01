# FILO VERDE · Contesto completo per continuare il lavoro

> Scritto il 1° dicembre 2026 in mattinata, durante Beautiful Hack 2026 (MAXXI, Roma).
> Destinatario: un altro assistente (Claude) o un membro del team che riprende il lavoro **senza la conversazione precedente**.
> Leggi tutto prima di toccare il codice. La sezione «COSA FARE ADESSO» è la lista operativa: eseguila in ordine.

---

## 1. Chi, dove, quando

- **Proprietario:** Antonio Ferone (Row Tech). GitHub: `FeroneAntonio`. Comunica in italiano, vuole risposte operative, tono diretto, poca teoria.
- **Evento:** Beautiful Hack 2026 · **Hackathon 1 «Cure più veloci e sicure»** (partner Lilly; organizzazione e giuria Codemotion e Beautiful Minds). Oggi, **1° dicembre 2026**, MAXXI Roma.
- **Orari:** check-point con i mentor alle **12:00** (anche registrazione del team sulla piattaforma Codemotion entro le 12). **Consegna entro le 16:00** tramite piattaforma Codemotion. Poi pitch.
- **Pitch: 3 minuti.** Slide facoltative. **Vogliono la demo live del prototipo** («vogliamo vedere una demo, non solo slide»).
- **Si può rispondere a una challenge o a entrambe.** Filo Verde risponde a **entrambe**.

## 2. Regole del bando (vincolanti)

Dalla slide «Regole»: team 3–5 persone · **il codice va scritto durante l’hackathon** · progetto con **licenza non commerciale** · consegna entro le 16 · pitch di 3 minuti · decisione della giuria insindacabile · progetto sottomesso tramite piattaforma Codemotion · check-point alle 12.
Da consegnare: nome del progetto, membri del team, **repository pubblico**, descrizione, tecnologie usate, demo.

Le 10 regole etiche della challenge:
1. Non commerciali (niente business, pubblicità, vendita, intermediazione, marketing).
2. **Senza marchi**: nessuna azienda, prodotto, brand (anche promotori e partner, quindi niente «Lilly» nel prodotto). **Nessun nome commerciale di farmaci.**
3. Open source su GitHub con licenza che esclude l’uso commerciale.
4. Nel rispetto delle regole: non aiutare ad aggirare valutazioni o ottenere farmaci non autorizzati o senza ricetta.
5. Nessuna vetrina: si verificano canali, non si vendono o consigliano prodotti, non si confrontano prezzi.
6. Fonti ufficiali, nessuna accusa: siti simulati in demo, nessun sito reale accusato.
7. Non diagnostiche: nessuna diagnosi, nessuna valutazione dell’idoneità a uno studio, nessuna interpretazione di sintomi.
8. Accanto al medico e al farmacista, mai al loro posto. Emergenza: **112**.
9. Nessun intervento sui farmaci (non suggerire, confrontare, dosare, modificare, sospendere).
10. Dati aperti o sintetici, nessun dato sanitario reale.

**Criteri di valutazione** (slide): Attinenza alle challenge · Impatto (bisogno reale) · **Accessibilità** (facile anche per chi ha poca dimestichezza con il digitale) · Qualità tecnica (solidità, scalabilità, uso della tecnologia; i tecnici Codemotion sono «molto severi») · Presentazione (pitch, video, demo).

**Mentor di dominio**: due rappresentanti di associazioni di pazienti, tra cui una persona con **diabete di tipo 1** (presidente di un’associazione di persone con diabete a Roma, dietista). In giuria anche una rappresentanza dei giovani farmacisti. **Priorità al diabete.**

### Le due challenge (dalla slide)
- **Ultimo Miglio**: spiegare in parole semplici gli studi clinici aperti e le tappe di una nuova terapia **a partire da registri e atti pubblici** · orientare tra studi, centri autorizzati e servizi, sempre insieme al medico · **alleggerire la parte pratica: documenti, rinnovi, viaggi per chi si cura lontano da casa**.
- **Farmaci Online Sicuri**: far riconoscere in modo semplice se una farmacia online è autorizzata · **aiutare a valutare offerte, annunci e messaggi sui social prima di comprare, cogliendo i segnali d’allarme** · **sensibilizzare giovani e famiglie**.

Dal briefing audio (trascritto in locale): la distanza tra la cura e il paziente «ha due facce» (arrivarci, e non perdersi online quando ci si arriva); 21 sanità regionali diverse; pazienti lontani dai grandi centri; molti non sanno che esistono studi clinici; l’IA e il web portano su siti non autorizzati.

## 3. ATTENZIONE: cosa NON usare

- La notte prima era stato fatto un prototipo chiamato «VIA CURA» in `~/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/via-cura-sandbox` (porte 3117/3118). **Non va consegnato**: è stato scritto prima dell’hackathon (regola 2). Tutto il codice valido è in questo repository, **creato e scritto oggi**.
- Anche il video e la presentazione fatti ieri mostrano il vecchio prototipo. Vanno **rifatti** su Filo Verde (vedi sezione 9).

## 4. Il progetto: Filo Verde

- **Nome:** Filo Verde (prima «VIA CURA», rinominato su richiesta). Gioco di parole con «numero verde» e il filo che accompagna.
- **Payoff:** «Il filo che ti accompagna fino alla cura». Messaggio di apertura: «La distanza dalla cura ha due facce».
- **Logo:** un filo che entra da fuori e percorre il **perimetro** di una croce (non una croce piena). Componente `app/logo.tsx`, icona `app/icon.svg`. Si disegna all’apertura (stroke-dashoffset).
- **Stile richiesto da Antonio:** sito **non uguale agli altri e non «AI style»**: niente sfondi a pallini, niente effetti generici da template; fruibile e accessibile prima di tutto. Palette verde scuro, carta, verde menta, accento lime. Titoli serif (Instrument Serif), testo Atkinson Hyperlegible (leggibilità per ipovisione).
- **Repository:** https://github.com/FeroneAntonio/filo-verde (rinominato da `via-cura`; GitHub reindirizza). Licenza **PolyForm Noncommercial 1.0.0** (`LICENSE.md`).
- **Cartella locale:** `/Users/antonioferone/Documents/Codex/2026-12-01/via-cura` (il nome della cartella è rimasto `via-cura`, va bene così).
- **Commit:** Antonio ha chiesto **di non inserire l’assistente come co-autore** nei commit. Nessuna riga «Co-Authored-By».

## 5. Architettura

- Next.js 16.4 (App Router), React 19, TypeScript, CSS senza framework, icone `lucide-react`. Node 24.
- `npm run dev` → http://127.0.0.1:3200 · `npm test` (node:test con strip-types) · `npm run build && npm start`.
- **Sicurezza:** `proxy.ts` genera una CSP con nonce per ogni richiesta (in sviluppo `style-src 'unsafe-inline'`, in produzione nonce). `next.config.ts` aggiunge X-Frame-Options, nosniff, Referrer-Policy no-referrer, Permissions-Policy, COOP, CORP, HSTS. `app/layout.tsx` chiama `await headers()` per rendere le pagine dinamiche (serve al nonce).
- **Privacy:** nessun cookie, nessun localStorage, nessun tracciamento. Stato solo in memoria (`app/providers.tsx`: modalità facile, scheda per il medico, notifiche).

### File principali
| File | Cosa fa |
|---|---|
| `app/page.tsx` | Home: «La distanza dalla cura ha due facce», due porte (Arrivare alla cura · Comprare sicuro online), numeri (393 giorni, 6 annunci su 10, 21 sanità regionali), striscia medici |
| `app/cura/flow.tsx` | Flusso cittadino: scelta patologia (oggi 6 demo da `lib/conditions.ts`) e regione facoltativa → tab **Studi aperti** (API live), **Le tappe di una cura**, **Curarsi lontano da casa** (checklist documenti, promemoria .ics, fuori regione/UE) |
| `app/api/studi/route.ts` | GET `?id=` solo da elenco chiuso → `lib/trials.ts` interroga **ClinicalTrials.gov API v2** (cache 1 h); se fallisce usa `data/snapshot.json` (istantanea datata) |
| `lib/trials.ts` | Adattatore: niente titoli né promotori (evita marchi), solo fase, tipo, centri italiani, link alla scheda NCT; confronto con 5 paesi UE; fasi spiegate in parole semplici; città tradotte in italiano |
| `app/online/online.tsx` | **Controlla un annuncio** (motore `lib/ad-check.ts`), **Verifica un sito** (domini simulati `.test`), **Allenati** (6 annunci simulati, punteggio) |
| `lib/ad-check.ts` | Regole spiegabili: senza ricetta, chat private, pagamenti non tracciabili, categorie da ricetta, promesse miracolose, urgenza, sconti ≥50%, spedizione discreta, estero. Mai giudizi sul venditore |
| `lib/calendar.ts` | Genera file .ics (RFC 5545) con allarme N giorni prima, sul dispositivo |
| `lib/content.ts` | Documenti per viaggio, passi fuori regione/UE, glossario, quiz, domini simulati, canali di accesso precoce (648, compassionevole, Fondo 5%) |
| `app/medico/page.tsx` | Area medici: 3 canali come checklist da spuntare con avanzamento, documenti, contatti, fonte AIFA |
| `app/scheda/page.tsx` | Scheda per il medico: domande scelte con «Chiedi al medico» + 2 di base, rimovibili, stampabili, «Ascolta» |
| `app/privacy/page.tsx` | Controlli dal vivo nel browser (cookie, storage, terze parti, intestazioni, URL) |
| `app/ui.tsx` | `Listen` (sintesi vocale del browser, it-IT), `Term` (glossario a tocco), `Source`, `Ask` (aggiunge alla scheda), `SheetBar` |
| `app/header.tsx` | Navigazione, **Modalità facile** (testo +40%, meno dettagli), contatore scheda |
| `tests/logic.test.ts` | 11 test: segnali, coerenza quiz/motore, domini, .ics, città/regione, normalizzazione studi |
| `scripts/snapshot.ts` | Rigenera `data/snapshot.json` dall’API pubblica |

## 6. Il catalogo dati di Codex (arrivato alle 10:25)

Antonio ha fatto preparare a Codex (GPT) un catalogo completo di tutte le patologie con fonti ufficiali.
- Originale: `/Users/antonioferone/Documents/Codex/2026-12-01/ho/outputs/VIA-CURA-catalogo.json` (39,8 MB) e note `VIA-CURA-passaggio-a-Claude.md`.
- **Copia nel repo:** `data/fonte/catalogo-2026-12-01.json.gz` (3,8 MB, gzip) e `data/fonte/catalogo-2026-12-01-note.md` (istruzioni di integrazione di Codex: **leggerle**).
- Chiavi: `fonti` (63, con ente, url, licenza, data) · `schede` (9 curate: diabete-1, diabete-2, diabete-gestazionale, diabete-altre-forme, fibrosi-polmonare, sclerosi-multipla, huntington, sla, fibrosi-cistica; con `synonyms`, `icd11_codes`, `plain`, `questions`, `trial_query_en`, `catalog_study_ids`, `source_ids`) · `legami_clinici_documentali` · `percorsi_servizi` (centro-e-documenti, rinnovi, fuori-regione, fuori-italia, ricerca, emergenza) · `indicatori_di_contesto` (11; **i 2 sugli screening sono «verifica primaria pendente»: NON mostrarli**) · `regole_di_presentazione` · `icd11_mms` (37.052; capitolo `X` = 17.704 codici di estensione da escludere dai primi risultati; i nomi hanno trattini iniziali «- - -» da ripulire) · `orphanet_it` (11.645, con stato, sinonimi, definizioni) · `issalute_az` (931, titolo + link) · `aifa_principi_attivi` (5.769, nome + ATC) · `aifa_atc` (7.222) · `aifa_registri_indicizzati` (730) · `aifa_648_atti` (291) · `istat_icd10_it_2005` (2.026, nomi italiani, es. A00 Colera) · `ema_medicinali_umani` (2.365, nomi INN, nessun marchio verificato) · `clinicaltrials_it` (4.033 studi con sedi italiane e stato per città) · `min_asl_2026` (106 ASL con indirizzo, telefono, sito) · `min_asl_comuni_2024` (7.898 relazioni comune→ASL) · `min_ricovero_pubbliche_2022` (508 ospedali) · `copertura`, `audit`.

**Decisioni prese sul catalogo (rispettale):**
- I `legami_clinici_documentali` per il diabete di tipo 2 elencano 25+ principi attivi: **NON mostrarli come lista al cittadino** (sembrerebbe terapia suggerita/confronto, regola 9). Mostrare solo il riferimento documentale (es. link alla Nota AIFA 100). Per il tipo 1 «insulina» può stare nel testo semplice.
- La ricerca dei principi attivi è **solo consultazione di nomenclatura** (nome non commerciale, ATC, fonte). Mai «trattamenti suggeriti».
- Non dedurre automaticamente «cura disponibile» o «solo ricerca» dal catalogo.
- Ogni voce mostra **ente, fonte, data**. Le voci senza scheda mostrano: «Scheda divulgativa non disponibile per questa voce. Consulta la fonte ufficiale o chiedi al servizio che ti segue.»
- Ricerca lato server via **POST** (il testo cercato non va in URL né nei log). Non importare il JSON nel bundle del browser.
- Attribuire OMS (ICD-11, CC BY-ND: nomi non modificati salvo rimozione dei trattini di gerarchia), Orphadata, Istat, AIFA, Ministero, EMA, ClinicalTrials.gov.

## 7. COSA FARE ADESSO (lista operativa, in ordine)

Stato al momento della scrittura: rinomina in Filo Verde fatta nel codice e su GitHub, nuovo logo a filo fatto (non ancora committati: fare commit appena possibile). Il resto è da fare.

1. **Commit e push** delle modifiche già fatte (rinomina, logo) senza co-autore. Messaggio in italiano.
2. **Indici del catalogo** — `scripts/build-catalog.ts` (node --experimental-strip-types): legge `data/fonte/catalogo-2026-12-01.json.gz`, scrive in `data/derived/`:
   - `search.json`: voci compatte `{id, kind, title, code?, syn?, url?, src}` per: schede (kind `scheda`, priorità massima), orphanet attive (`orphanet`), issalute (`issalute`), istat icd10 (`istat`), icd11 esclusi capitoli `X` e `V` e nomi ripuliti dai trattini (`icd11`), principi attivi AIFA (`principio`, con ATC), EMA (`ema`). Campo normalizzato per la ricerca (minuscole, senza accenti, apostrofi e trattini uniformati).
   - `details/` o un file per tipo con i campi estesi (definizioni Orphanet, url, stato), `schede.json` (schede + percorsi + fonti + regole + indicatori verificati), `trials.json` compatto, `asl.json` (comune→ASL + contatti ASL 2026).
   - Aggiungere uno script npm `"catalog": "node --experimental-strip-types scripts/build-catalog.ts"`.
3. **API di ricerca** `app/api/cerca/route.ts` (POST `{q, kind?, offset?}`): in memoria, ordine: codice esatto (5A10, F32, ORPHA:58 → orphanet 58, ATC) → schede → titolo che inizia con → contiene; priorità italiana (scheda > issalute > orphanet > istat > icd11 > principio > ema). Risposta: 20 risultati + totale + conteggi per tipo (servono ai filtri).
4. **Pagina di ricerca in /cura** (sostituisce le 6 tessere, che restano come «In evidenza»): campo grande, **filtri per tipo** richiesti da Antonio (Tutto · Schede guidate · Malattie rare (Orphanet) · Classificazione OMS · Salute A–Z (ISSalute) · Nomi italiani (Istat) · Principi attivi), con conteggi, «Mostra altri». **Diabete di tipo 1 in evidenza per primo** con pulsante «Trova il riferimento per il tuo percorso».
5. **Pagina voce** `app/voce/[id]/page.tsx`: titolo, tipo, codice, definizione (Orphanet), ente+fonte+data con link, eventuale articolo ISSalute con stesso titolo, studi dal catalogo che citano la condizione (stato della sede o «stato non indicato», data snapshot), link CTIS, «Chiedi al medico», messaggio «Scheda divulgativa non disponibile…» se manca. Per le 9 schede: aprire il flusso guidato esistente (adattare `lib/conditions.ts` per prendere le schede dal catalogo, con `questions` e `trial_query_en`).
6. **Trova la tua ASL** (diabete per primo, poi tab «Curarsi lontano da casa»): campo comune → ASL competente (anno 2024 della corrispondenza) con indirizzo, telefono e sito 2026. Se più risultati (es. Roma), farli scegliere. POST, nessun dato salvato.
7. **Percorsi servizi**: mostrare `percorsi_servizi` (documenti, rinnovi, fuori regione, UE, ricerca, emergenza) nella tab «Curarsi lontano da casa», con fonti.
8. **Test**: aggiungere ai test i controlli di integrazione di Codex: `diabete tipo 1`, `5A10`, `T1D` → scheda prioritaria; `MODY` → altre forme; `Malattia di Alexander`, `ORPHA:58`, `F32`, `colera` → voce consultabile; principio attivo → anagrafica con fonte senza lista di trattamenti; sede non `RECRUITING` → stato riportato o «stato non indicato».
9. **Stile non «AI»**: niente pallini né pattern a puntini; ridurre l’effetto «pillole ovunque» (raggi più contenuti su pulsanti e schede); usare il **filo** come segno grafico (linea che collega le tappe, sottolineature a filo), restando leggibile.
10. **Verifiche**: `npx tsc --noEmit`, `npm test`, `npm run build`, prova in browser desktop e **mobile 375 px e 320 px**, **Modalità facile**, tastiera.
11. **Commit e push** frequenti, senza co-autore.
12. **Video e presentazione** nuovi su Filo Verde (sezione 9).
13. **Consegna su Codemotion entro le 15:40**: nome Filo Verde, team, repo pubblico, descrizione (dal README), tecnologie, demo.

## 8. Pitch da 3 minuti (struttura concordata)

- **0:00–0:20 Apertura** (anche dal video): «Immagina di ricevere una diagnosi. La cura esiste, è approvata in Europa. Ma in Italia arriverà, in media, tra 393 giorni. Tredici mesi a cercare risposte da soli, online, dove sei annunci illeciti su dieci non vengono riconosciuti.»
- **0:20–2:30 Demo live**: cercare «diabete tipo 1» → scheda guidata → studi reali dal registro pubblico (live) e centri nella propria regione → trova la tua ASL → documenti e promemoria nel calendario → «Chiedi al medico» → scheda stampabile. Poi una malattia rara fuori demo (Malattia di Alexander) con fonte ufficiale. Poi Comprare sicuro: incollare un annuncio sospetto → segnali d’allarme → Allenati. Mostrare Modalità facile e «Ascolta».
- **2:30–3:00 Chiusura**: privacy dal vivo, regole rispettate per costruzione, codice aperto. «I 393 giorni non li possiamo cancellare. Ma nessuno dovrà più attraversarli da solo.»

## 9. Asset di ieri riutilizzabili (solo come materiale, non il codice)

- **Voce ElevenLabs** (voce «Luca – Warm Italian Narrator», testo del pitch cinematografico): `~/Downloads/ElevenLabs_2026-12-01T06_10_54__s50_sim75_v4.mp3` (1:24). Testo in `~/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/video/narrazione.json` (parla di «VIA CURA»: **va rigenerata con «Filo Verde»** in ElevenLabs, l’account di Antonio è sul piano a pagamento).
- **Musica** ElevenLabs «Time to Heal» (1:30, licenza col piano pagato): `~/Downloads/Time_to_Heal_2026-12-01T062132.mp3`.
- **Clip video** generate con ElevenLabs (Seedance, 720p, senza marchi, persone fittizie): sala d’attesa, orologio, notte con telefono, medico con la scheda, uscita dall’ospedale. Copie in `~/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/video/clips/` (attesa, orologio, notte, medico, uscita `.mp4`).
- **Regia video** automatica (Playwright + ffmpeg, cattura fotogrammi CDP ad alta qualità, sottotitoli, mix voce/musica con ducking): `.../work/video/crea-video.mjs`. **Va adattata** ai selettori e alle pagine di Filo Verde prima di usarla.
- **Presentazione** (artifact Slides, 17 slide, racconto «due facce»): https://claude.ai/artifact/7uNyg5sAKBTb1Bnx693jeq — parla di VIA CURA e del vecchio prototipo: aggiornare nome, logo e schermate.
- Server locali di ieri (3117, 3118) possono essere spenti: non servono.

## 10. Cose da non dimenticare

- Mai scrivere «Lilly» o nomi commerciali nel prodotto.
- Gli studi clinici: mostrare che partecipare lo valuta il centro con il medico; mai «sei idoneo».
- Dati sugli screening oncologici del catalogo: non pubblicarli (verifica pendente).
- Ogni pagina: rimando a medico, farmacista, SSN e 112 (già nel footer).
- Il testo cercato o incollato non deve uscire dal dispositivo o dal nostro server, né finire nei log.
