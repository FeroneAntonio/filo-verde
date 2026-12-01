# CONTESTO — leggere prima di toccare il progetto

Questo file è la fonte unica di contesto per **tutte le AI** che lavorano qui (Claude, Codex, Cursor, Copilot, Gemini, ecc.) e per le persone. Se qualcosa qui dentro è in conflitto con ciò che intuisci dal codice, vale questo file; se è superato, aggiornalo (vedi «Come si mantiene»).

## Cos'è
**Filo Verde** (nome precedente: *VIA CURA*; payoff «Il filo che ti accompagna fino alla cura»): web app italiana per **Beautiful Hack 2026 · Hackathon 1 «Cure più veloci e sicure»**. Risponde a due challenge:
- **Ultimo Miglio**: studi clinici in reclutamento (dati live da ClinicalTrials.gov), tappe di una cura, curarsi lontano da casa, promemoria `.ics`, scheda di domande per il medico, area medici (accesso precoce: L. 648/1996, uso compassionevole, Fondo AIFA 5%).
- **Farmaci Online Sicuri**: controllo di annunci (segnali d'allarme), verifica sito (elenco simulato), allenamento con annunci simulati.

Hackathon del 1° dicembre 2026 (MAXXI, Roma): consegna entro le 16:00 su piattaforma Codemotion, pitch da 3 minuti con demo live. Il codice deve essere scritto durante l'hackathon: **non importare nulla dal vecchio prototipo «VIA CURA» della notte prima**.

Pubblico: persone con poca dimestichezza digitale, anziani, famiglie, giovani. Tono: parole semplici, mai paternalistico. «Accanto al medico, mai al suo posto.»

## Regole non negoziabili (vincoli del bando e del progetto)
1. **Non commerciale.** Licenza PolyForm Noncommercial 1.0.0 (`LICENSE.md`). Nessun marchio, nessun nome commerciale: degli studi si mostrano fase, centri e identificativo, **mai titoli o promotori**.
2. **Nessuna diagnosi.** I sintomi non vengono interpretati. Nessun consiglio su farmaci o dosaggi. Rimandi a medico, farmacista, SSN e 112 in ogni pagina.
3. **Solo dati aperti o sintetici**, dichiarati come tali. Gli annunci del quiz e i domini `*-demo.test` sono inventati: nessun venditore o sito reale viene giudicato.
4. **Privacy by default.** Nessuna registrazione, nessun cookie, nessun `localStorage`, nessun tracciamento. Lo stato (modalità facile, scheda del medico) vive solo in memoria (`app/providers.tsx`) e sparisce chiudendo la pagina. Il testo che l'utente incolla per il controllo annunci **non lascia mai il browser**.
5. **Al registro esterno arriva solo un termine scelto da un elenco chiuso** (`lib/conditions.ts`, campo `query`). Mai testo libero. L'API `/api/studi` accetta solo `id` noti.
6. **Il motore dei segnali non giudica il venditore**: elenca segnali, spiega perché, rimanda alle fonti ufficiali (`lib/ad-check.ts`). Regole deterministiche e spiegabili, niente LLM a runtime.
7. **Accessibilità** è una funzione, non un extra: modalità facile (testo +40%), «Ascolta» (sintesi vocale del browser), glossario, Atkinson Hyperlegible, target ≥ 48 px, tastiera, `prefers-reduced-motion`.
8. **Ogni affermazione ha una fonte** (`lib/sources.ts`, mostrata con data di consultazione tramite il componente `Source`).

## Stack
Next.js 16 (App Router) · React 19 · TypeScript · CSS a mano (`app/globals.css`, nessun framework) · icone `lucide-react` · test con `node:test`.

> **Due file di contesto, due ruoli.** Questo file (`CONTESTO.md`, radice) contiene regole stabili, mappa e procedura: lo leggono tutte le AI. `docs/CONTESTO.md` è il passaggio di consegne di Antonio: regole del bando in extenso, decisioni sul catalogo dati, **lista operativa «COSA FARE ADESSO»**, struttura del pitch. Leggi entrambi. In caso di conflitto sulle regole, vale il più restrittivo.

> **Next.js 16 ha breaking changes rispetto a ciò che conosci.** Prima di scrivere codice Next leggi la guida pertinente in `node_modules/next/dist/docs/` (vedi `AGENTS.md`). Esempio già incontrato: il middleware si chiama `proxy.ts`, non `middleware.ts`.

## Mappa del codice
| Percorso | Ruolo |
|---|---|
| `lib/conditions.ts` | Elenco chiuso di patologie (id, nome, query inglese per il registro), regioni e città dei centri |
| `lib/trials.ts` | Adattatore ClinicalTrials.gov API v2, normalizzazione studi, fasi spiegate, confronto con 5 paesi UE |
| `lib/ad-check.ts` | Regole dei segnali d'allarme per annunci (livelli alto/medio/basso) |
| `lib/content.ts` | Testi: documenti di viaggio, glossario, quiz simulato, domini demo, canali di accesso precoce |
| `lib/calendar.ts` | Generatore `.ics` (RFC 5545) lato browser |
| `lib/sources.ts` | Fonti istituzionali + data di consultazione |
| `app/logo.tsx` · `app/icon.svg` | Logo a filo (perimetro di una croce, tracciato all'apertura) |
| `data/fonte/` | Catalogo dati di Codex compresso (`.json.gz`) + note di integrazione. **Non importarlo nel bundle del browser**; ricerca lato server via POST |
| `app/api/studi/route.ts` | Studi live (cache 1 h); se il registro non risponde usa `data/snapshot.json` (datato) |
| `app/cura/` · `app/online/` · `app/medico/` · `app/scheda/` · `app/privacy/` | Le pagine. `/privacy` esegue controlli dal vivo nel browser |
| `app/providers.tsx` · `app/ui.tsx` | Stato condiviso in memoria; componenti `Listen`, `Term`, `Source`, `Ask`, `SheetBar` |
| `proxy.ts` · `next.config.ts` | CSP con nonce per richiesta, anti-iframe, nosniff, no-referrer, HSTS, permessi disattivati |
| `scripts/snapshot.ts` | Rigenera `data/snapshot.json` (paracadute se la rete cade) |
| `tests/logic.test.ts` | Test di logica: segnali, calendario, domini, studi, coerenza quiz↔motore |

Invarianti da non rompere: ogni annuncio del quiz con `risky: true` deve produrre almeno un segnale in `checkAd` (c'è un test); il layout legge `headers()` perché Next applichi il nonce CSP; non aggiungere script o stili esterni (la CSP li blocca).

## Comandi
```sh
npm install
npm run dev      # http://127.0.0.1:3200
npm test         # test di logica
npm run check    # tsc --noEmit
npm run build && npm start
node --experimental-strip-types scripts/snapshot.ts   # aggiorna l'istantanea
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
**Ogni volta che cambia qualcosa che le altre AI devono sapere** (una decisione, un vincolo, una regola, la struttura, un comando, un debito noto) **aggiorna questo file nello stesso lavoro, poi committa e pusha subito**:
1. modifica la sezione pertinente e aggiungi una riga in «Registro» (data in cima, voce breve);
2. `git add CONTESTO.md && git commit -m "docs: contesto — <cosa è cambiato>"`;
3. `git push`.
Non rimandare: un contesto non pushato è un contesto che le altre AI non vedono. Non metterci cronaca di lavoro né cose già ovvie dal codice: solo ciò che cambia il modo di lavorare.

## Stato noto e debiti
- Il rename a Filo Verde è completo nel codice. Resta solo il nome della cartella locale (`via-cura`), voluto. `package.json` e `package-lock.json` si chiamano `filo-verde`. Il repository GitHub è `FeroneAntonio/filo-verde` (il vecchio `via-cura` viene reindirizzato): usa questo URL come `origin`.
- Il catalogo dati è stato consegnato ma **non ancora integrato**: gli indici, la ricerca `/api/cerca`, le pagine voce e «Trova la tua ASL» sono nella lista operativa di `docs/CONTESTO.md`.
- Dal catalogo **non mostrare** i 2 indicatori sugli screening oncologici (verifica pendente) né liste di principi attivi per il diabete di tipo 2 (sembrerebbe terapia suggerita).
- Le patologie guidate oggi sono 6 (demo). Aggiungerne richiede `lib/conditions.ts` + rigenerare lo snapshot.
- **Niente co-autore dell'assistente nei commit** (richiesta di Antonio): garantito dall'hook `.githooks/commit-msg` (vedi Convenzioni).

## Registro
- 2026-12-01 — `nuovo-main` è diventato `main` (force-push); la vecchia storia resta nel branch locale `backup-main-prima-riscrittura` di chi l'ha creato. Chi aveva cloni: `git fetch && git reset --hard origin/main`. Aggiunto l'hook anti co-autore AI.
- 2026-12-01 — Creato questo file. La storia git è stata riscritta in commit tematici su un branch destinato a diventare il nuovo `main`, poi riallineata con il lavoro di Antonio (rename, logo, catalogo, `docs/CONTESTO.md`).
