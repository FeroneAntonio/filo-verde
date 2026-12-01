# CONTESTO — leggere prima di toccare il progetto

Questo file è la fonte unica di contesto per **tutte le AI** che lavorano qui (Claude, Codex, Cursor, Copilot, Gemini, ecc.) e per le persone. Se qualcosa qui dentro è in conflitto con ciò che intuisci dal codice, vale questo file; se è superato, aggiornalo (vedi «Come si mantiene»).

## Cos'è
**Filo Verde** (nome precedente: *VIA CURA*; payoff «Il filo che ti accompagna fino alla cura»): web app italiana per **Beautiful Hack 2026 · Hackathon 1 «Cure più veloci e sicure»**. Risponde a due challenge:
- **Ultimo Miglio**: studi clinici in reclutamento (dati live da ClinicalTrials.gov), tappe di una cura, curarsi lontano da casa, promemoria `.ics`, scheda di domande per il medico, area medici (accesso precoce: L. 648/1996, uso compassionevole, Fondo AIFA 5%).
- **Farmaci Online Sicuri**: verifica dei siti e allenamento con annunci simulati.

Hackathon del 1° dicembre 2026 (MAXXI, Roma): consegna entro le 16:00 su piattaforma Codemotion, pitch da 3 minuti con demo live. Il codice deve essere scritto durante l'hackathon: **non importare nulla dal vecchio prototipo «VIA CURA» della notte prima**.

Pubblico: persone con poca dimestichezza digitale, anziani, famiglie, giovani. Tono: parole semplici, mai paternalistico. «Accanto al medico, mai al suo posto.»

## Regole non negoziabili (vincoli del bando e del progetto)
1. **Non commerciale.** Licenza PolyForm Noncommercial 1.0.0 (`LICENSE.md`). Nessun marchio, nessun nome commerciale: degli studi si mostrano fase, centri e identificativo, **mai titoli o promotori**.
2. **Nessuna diagnosi.** I sintomi non vengono interpretati. Nessun consiglio su farmaci o dosaggi. Rimandi a medico, farmacista, SSN e 112 in ogni pagina.
3. **Solo dati aperti o sintetici**, dichiarati come tali. Gli annunci del quiz sono inventati. La verifica di un dominio reale consulta il registro ufficiale pertinente e riporta il perimetro del risultato, senza giudicare il venditore.
4. **Privacy by default.** Nessuna registrazione, nessun cookie, nessun `localStorage`, nessun tracciamento. Lo stato (modalità facile, scheda del medico e gioco) vive solo in memoria (`app/providers.tsx`) e sparisce chiudendo la pagina. Il gioco sugli annunci funziona sul dispositivo.
5. **Al registro degli studi arriva solo un termine scelto da un elenco chiuso** (schede del catalogo, campo `trial_query_en`, o scenari verificati, campo `enTerm`). L’API `/api/studi` accetta via POST soltanto identificativi noti e risponde con `no-store`. Nella verifica del commercio online si usa il solo hostname: il server confronta il CSV ufficiale del CNOP per la Francia. Per l’Italia usa l’istantanea datata del registro del Ministero (indici SHA-256 dei soli hostname). L’assenza viene mostrata solo se tutte le aree territoriali presenti nel modulo sono state consultate. Per gli altri Paesi UE la pagina mostra il perimetro e il riferimento ufficiale.
6. **Il motore dei segnali non giudica il venditore**: elenca segnali, spiega perché, rimanda alle fonti ufficiali (`lib/ad-check.ts`). Regole deterministiche e spiegabili, niente LLM a runtime.
7. **Accessibilità** è una funzione, non un extra: modalità facile (testo più grande), glossario, Atkinson Hyperlegible, target ≥ 48 px, tastiera, `prefers-reduced-motion`.
8. **Ogni affermazione ha una fonte** (`lib/sources.ts`, mostrata con data di consultazione tramite il componente `Source`).

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · CSS a mano (`app/globals.css`, nessun framework) · icone `lucide-react` · test con `node:test`.

> **Next.js 16 ha breaking changes rispetto a ciò che conosci.** Prima di scrivere codice Next leggi la guida pertinente in `node_modules/next/dist/docs/` (vedi `AGENTS.md`). Esempio già incontrato: il middleware si chiama `proxy.ts`, non `middleware.ts`.

## Mappa del codice
| Percorso | Ruolo |
|---|---|
| `lib/conditions.ts` | Regioni e corrispondenze con le città dei centri |
| `lib/trials.ts` | Adattatore ClinicalTrials.gov API v2, normalizzazione studi, fasi spiegate, confronto con 5 paesi UE |
| `lib/ad-check.ts` | Regole dei segnali d'allarme per annunci (livelli alto/medio/basso) |
| `lib/content.ts` | Testi: documenti di viaggio, glossario, quiz simulato, domini demo, canali di accesso precoce |
| `lib/calendar.ts` | Generatore `.ics` (RFC 5545) lato browser |
| `lib/sources.ts` | Fonti istituzionali + data di consultazione |
| `app/logo.tsx` · `app/icon.svg` | Logo a filo (perimetro di una croce, tracciato all'apertura) |
| `data/fonte/` | Catalogo dati di Codex compresso (`.json.gz`) + note di integrazione. **Non importarlo nel bundle del browser**; ricerca lato server via POST |
| `scripts/build-catalog.ts` · `lib/catalog.ts` | Generazione degli indici, ricerca sul server, dettaglio, dati ASL e studi da snapshot |
| `app/api/cerca/` · `app/api/asl/` · `app/api/studi/` | POST per catalogo, comuni e studi. Lo scambio con il registro può usare una cache server di un’ora e uno snapshot datato. |
| `lib/search-orchestrator.ts` · `app/voce/[id]/` | Scenari ricercabili nell’indice, con vista cittadino e specialistica, fonti e profilo simulato in memoria. |
| `app/tabs.tsx` | Navigazione a tab condivisa, con frecce e pannelli associati |
| `app/cura/` · `app/online/` · `app/medico/` · `app/scheda/` · `app/privacy/` | Le pagine. `/privacy` esegue controlli dal vivo nel browser |
| `app/providers.tsx` · `app/ui.tsx` | Stato condiviso in memoria; componenti `Term`, `Source`, `Ask`, `SheetBar` |
| `proxy.ts` · `next.config.ts` | CSP con nonce per richiesta, anti-iframe, nosniff, no-referrer, HSTS, permessi disattivati |
| `scripts/snapshot.ts` | Rigenera `data/snapshot.json` (paracadute se la rete cade) |
| `tests/logic.test.ts` | Test di logica: segnali, calendario, domini, studi, coerenza quiz↔motore |

Invarianti da non rompere: ogni annuncio del quiz con `risky: true` deve produrre almeno un segnale in `checkAd` (c'è un test); il layout legge `headers()` perché Next applichi il nonce CSP; non aggiungere script o stili esterni (la CSP li blocca).

## Cosa fa ogni pagina
| Pagina | Funzione |
|---|---|
| `/cura` | Ricerca nel catalogo per nome, codice, sinonimo o sigla. Il diabete di tipo 1 apre il percorso in evidenza. `/cura?scheda=diabete-1` apre la scheda guidata: studi dal registro, regione facoltativa, ASL, documenti, promemoria, domande per il medico. |
| `/voce/[id]` | Fonte, data, eventuale definizione e studi associati da uno snapshot datato. Gli scenari di diabete di tipo 1, emicrania, SLA, brentuximab vedotin, teplizumab e tominersen hanno una scheda dedicata. L’iter italiano per una nuova indicazione di brentuximab vedotin è simulato. Le schede mostrano stato regolatorio, tempi documentati, mappa dei centri e confronto UE quando ci sono conteggi. |
| `/online` | Verifica dei siti nei registri ufficiali e semafori nella pagina, vetrina fittizia con indizi guidati e gioco «Smaschera l’annuncio» con avanzamento in memoria. |
| `/area` · `/cura` (professionista) | Dashboard con Percorso di cura, ingresso per principio attivo o patologia, quadro operativo AIFA/PTR e checklist per indicazione. Le fonti regionali sono mostrate quando documentate. |
| `/medico` | Checklist di accesso precoce con profilo professionista simulato. La demo non autentica professionisti sanitari. |
| `/fonti` | Fonti istituzionali del catalogo e riferimenti citati nelle pagine, con data di consultazione. |
| `/privacy` | Verifiche nel browser e descrizione di cosa resta sul dispositivo e cosa arriva al server. |

## Regole sui dati
- La linea della ricerca usa le date di avvio e rilevazione dell’esito principale di ClinicalTrials.gov e distingue valori effettivi e stimati. La mappa ordina i centri nel browser e permette di cambiare l’elenco mostrato. Usa coordinate pubbliche del presidio dove documentate, altrimenti quelle del comune. La base è un ritaglio WebP in EPSG:4326 del raster [Natural Earth II con rilievi e acqua v3.2.0](https://www.naturalearthdata.com/downloads/10m-raster-data/10m-natural-earth-2/10m-natural-earth-ii-with-shaded-relief-and-water/) di [pubblico dominio](https://www.naturalearthdata.com/about/terms-of-use/).
- Ogni principio attivo ha una scheda con sei tappe proprie. Mantieni separati lo storico della patologia, gli esiti di un singolo studio e i tempi di autorizzazione o rimborso. L’anagrafica AIFA da sola non documenta rimborsabilità, indicazione o recepimento regionale.
- Gli indici in `data/derived/` si generano con `npm run catalog` (lo fanno da soli dev, build e test) e restano sul server.
- Le API `/api/cerca`, `/api/asl`, `/api/studi` usano POST: il testo cercato non entra negli URL né nei log. Al registro esterno vanno solo termini predefiniti. Se il registro non risponde si mostra l'istantanea con la sua data.
- Studi: distingui lo stato complessivo dallo stato della sede; calcola le distanze solo nel browser; se quello della sede manca, dillo. I riferimenti AIFA sono documentazione: mai elenchi di trattamenti suggeriti.
- ASL: separa l'anno della corrispondenza comune-ASL dall'anno dei recapiti. Un comune può avere più ASL (Roma).
- Testo degli annunci, domande della scheda e promemoria restano nel browser. Modalità facile e scheda sono solo in memoria.
- Gli indicatori di screening con verifica primaria pendente non vanno nelle schermate pubbliche.

## Demo (pitch da 3 minuti)
Cerca «diabete tipo 1», apri studi e riferimenti ASL, crea un promemoria, aggiungi una domanda alla scheda. Cerca «Malattia di Alexander» per mostrare una voce senza percorso editoriale. Chiudi con un annuncio sintetico, il quiz e i controlli privacy. Verifica sempre tastiera, schermi stretti e modalità facile.

## Comandi
```sh
# Node.js 24
npm ci
npm run dev      # http://127.0.0.1:3200
npm test         # test di logica
npm run check    # tsc --noEmit
npm run build && npm start  # usa PORT oppure 3000
npm run snapshot           # aggiorna l’istantanea dal registro
npm run snapshot:ingredienti # aggiorna i trial associati agli INN curati
```
Prima di dichiarare finito un lavoro: `npm run check` e `npm test` verdi.

## Convenzioni
- Lingua: **italiano** per testi utente, commenti, messaggi di commit. Nomi di codice in inglese dove già lo sono.
- Commit piccoli e tematici, formato `tipo: descrizione` (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`). Un commit = un'idea. Mai un unico commit enorme.
- Dati immutabili, niente mutazioni, funzioni piccole, niente `console.log` lasciati.
- Non committare `.env*`, segreti, `.idea/`.
- **Nessun assistente AI come co-autore.** Niente `Co-Authored-By` né «Generated with…» nei commit. L'hook `.githooks/commit-msg` toglie queste righe da solo; si attiva con `npm install` (script `prepare`) oppure a mano con `git config core.hooksPath .githooks`. Se la tua AI aggiunge la firma, l'hook la ripulisce: non aggirarlo.
- `AGENTS.md` contiene un blocco gestito da `next dev` (tra i marcatori `BEGIN/END:nextjs-agent-rules`): non modificarlo, scrivi fuori dai marcatori.

## Come si mantiene questo file

Aggiorna questo file quando cambia una decisione, un vincolo, la struttura o un comando importante. Registra la modifica in una riga qui sotto e segui le indicazioni della sessione su commit e push. Conserva solo informazioni pubbliche rilevanti per il progetto.

## Stato

- Il nome pubblico è Filo Verde. `package.json` e `package-lock.json` usano `filo-verde`. Come `origin` usa il repository `FeroneAntonio/filo-verde`.
- Sono disponibili indice, ricerca filtrabile, pagine voce, nove schede guidate e ricerca ASL. Il percorso in evidenza parte dal diabete di tipo 1.
- Gli indicatori sugli screening ancora da verificare restano fuori dalle schermate pubbliche. I riferimenti AIFA sono documentali e il prodotto evita di presentare elenchi di trattamenti suggeriti.
- La vista pazienti e caregiver è pubblica. L’area specialistica è oggi un’anteprima. In un servizio operativo i permessi e i livelli di dettaglio saranno definiti per ruolo in base alla normativa vigente.

## Registro
- 2026-12-01 — La mappa dei centri usa una base raster locale con rilievi e coste del Mediterraneo.
- 2026-12-01 — Aggiunta la specifica [GIOCO-SMASCHERA-ANNUNCIO.md](GIOCO-SMASCHERA-ANNUNCIO.md) per trasformare l’allenamento di `/online` in un gioco a frammenti con il filo del logo che si disegna. Non ancora implementata.
- 2026-12-01 — Accesso simulato e profilo in memoria, area personale, menu per ruolo, autocompletamento del catalogo ed esportazione locale della scheda in PDF.
- 2026-12-01 — Aggiornate la grafica e la navigazione del prototipo. Aggiunta la pagina pubblica delle fonti.
- 2026-12-01 — Integrati il catalogo, i percorsi ASL e gli studi. Aggiornati privacy, accessibilità e comando di produzione.
- 2026-12-01 — Cronologia organizzata in commit tematici. Aggiunto l’hook che rimuove le attribuzioni automatiche ad assistenti.
- 2026-12-01 — Creato questo file. La storia git è stata riscritta in commit tematici su un branch destinato a diventare il nuovo `main`, poi riallineata con il lavoro di Antonio (rename, logo, catalogo).
- 2026-12-01 — Eliminata la cartella `docs/`: `docs/CONTESTO.md` è confluito in questo file, che è l'unico file di contesto.
