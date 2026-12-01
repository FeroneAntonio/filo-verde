# Specifica di sviluppo — «Smaschera l'annuncio» + il filo

Documento per l'agente che implementa. Prima di scrivere codice leggi `CONTESTO.md` e `AGENTS.md` (Next.js 16 ha breaking changes: consulta `node_modules/next/dist/docs/` prima di toccare codice Next). Dove questo file e `CONTESTO.md` divergono, vale `CONTESTO.md`.

## 1. Obiettivo

Trasformare l'allenamento della scheda «Allenati» di `/online` (oggi: quiz sì/no su 6 annunci simulati) in un gioco in cui la persona **tocca i pezzi sospetti di un annuncio**, poi vede quali segnali ha trovato, quali le sono sfuggiti e perché. Mentre trova segnali, **il filo del logo (la croce) si disegna**.

Perché questa idea: riusa il motore deterministico `checkAd`, il quiz e il logo già esistenti, e si dimostra in 30 secondi nel pitch (annuncio q3, 5 segnali).

Fuori scopo (non farlo): classifiche, account, streak, badge, `localStorage`, tracciamento, nuovi giochi (es. «sito vero o finto»), modifiche alle API o alla CSP.

## 2. Vincoli non negoziabili (da `CONTESTO.md`)

- Nessun `localStorage`, cookie o tracciamento. Lo stato vive solo in memoria (`app/providers.tsx`) e sparisce chiudendo la pagina.
- **Il motore non giudica il venditore**: elenca segnali da verificare, mai «sito/venditore pericoloso». Dati e annunci sono sintetici e dichiarati tali.
- Nessuna diagnosi, nessun consiglio su farmaci. Tono semplice, mai paternalistico: niente «sbagliato», niente colpa.
- Accessibilità come funzione: bersagli ≥ 48 px, tastiera, modalità facile (`html[data-easy="on"]` porta il font a 157,5%), `prefers-reduced-motion`, informazione mai solo nel colore.
- Ogni affermazione ha una fonte (`lib/sources.ts`, componente `Source`).
- Dati immutabili, funzioni piccole, niente `console.log`, file sotto ~800 righe.
- Lingua: italiano per testi, commenti e commit. Commit piccoli e tematici `tipo: descrizione`. **Nessun co-autore AI** né «Generated with…» (l'hook `.githooks/commit-msg` li toglie; non aggirarlo).
- Prima di dichiarare finito: `npm run check` e `npm test` verdi.

## 3. Stato attuale del codice (verificato)

| Cosa | Dove |
|---|---|
| Motore segnali: `checkAd(text, kind)`, tipi `Signal`, `Level`, `ProductKind` | `lib/ad-check.ts` (`matchRule` riga 56, `checkAd` riga 61). Ogni regola dà **al più un** match: `input.match(pattern)`, senza flag `g`. |
| Quiz: tipo `QuizItem` e 6 annunci `q1…q6` | `lib/content.ts` righe 31–52 |
| Quiz attuale, componente `Training` | `app/online/online.tsx` righe 119–182 (focus gestito con `heading` ref + `focusOnUpdate`) |
| Stato in memoria: `Progress.quiz = { answered, score, total }` e `track()` | `app/providers.tsx` righe 16–21, 42 |
| Riquadro «riprendi» che legge `progress.quiz` | `app/area/dashboard.tsx` righe 62, 95–97 (testo fisso «6 annunci simulati» a riga 96) |
| Logo: path della croce, costante **non esportata** `cross` | `app/logo.tsx` riga 5 (gradiente con id `filo-verde-gradiente`) |
| CSS esistente riusabile: `.ad`, `.ad-channel`, `.result[data-tone]`, `.signals li[data-level]`, `.quote`, `.tags`, `.chip`, `.progress-pill`, `.button.danger/.ok/.primary` | `app/globals.css` (righe ~101, 242, 294–314) |
| `prefers-reduced-motion` globale: azzera `animation` e `transition` su tutto | `app/globals.css` righe ~630–633 |
| Test esistenti che fissano il comportamento del motore | `tests/ad-products.test.ts`, `tests/logic.test.ts` (riga 25: coerenza quiz↔motore) |
| CSP | `proxy.ts` riga 14: `style-src-attr 'unsafe-inline'` → gli attributi `style` e gli attributi SVG sono ammessi (il codice già usa `style={{ "--i": i }}`) |

Comandi: `npm run dev` (http://127.0.0.1:3200), `npm test` (esegue prima `npm run catalog`), `npm run check` (`tsc --noEmit`).

### Segnali oggi riconosciuti per annuncio (eseguito sul motore)

| Annuncio | Rischioso | Segnali (id → frammento che il motore trova) |
|---|---|---|
| q1 | sì | `privato` → «Scrivimi» · `miracolo` → «Risultati garantiti» |
| q2 | no | — |
| q3 | sì | `categorie` → «antibiotici» · `pagamento` → «con ricarica» · `urgenza` → «solo oggi» · `sconto` → «sconto del 70%» · `discreto` → «spedizione discreta» |
| q4 | sì | `cura` → «guarisce l’ansia» · `miracolo` → «miracoloso» (la stessa regola scatta anche su «senza effetti collaterali», ma `match()` ne restituisce uno solo) |
| q5 | no | — |
| q6 | sì | `categorie` → «ormoni» · `privato` → «contattami» · `discreto` → «senza controlli» · `estero` → «dall’estero» |

Totale: **13 segnali** su 4 annunci rischiosi; q2 e q5 sono sicuri.

**Attenzione a q1:** «senza ricetta!» **non** è un segnale per il motore, perché la regola `ricetta` scatta solo se c'è anche una categoria soggetta a ricetta (e un test lo fissa: `"Capsule dimagranti senza ricetta, formato da 30 unità."` → `nessuno`). Una persona attenta lo toccherà: va trattato come «tocco in più» con una nota gentile (vedi §5), **non** va cambiato il motore.

## 4. Come funziona il gioco (UX)

1. L'annuncio simulato è mostrato a **frammenti**. Ogni frammento è un bottone a due stati (`aria-pressed`).
2. Due azioni sempre visibili, su **tutti** gli annunci (altrimenti il bottone «non vedo segnali» rivelerebbe quali sono sicuri):
   - **«Non vedo segnali»** → invia una selezione vuota;
   - **«Ho finito»** → invia la selezione; disabilitato finché non c'è almeno un frammento selezionato.
3. Alla rivelazione, ogni frammento mostra uno stato (testo + icona + bordo, mai solo colore):
   - **Trovato**: contiene un segnale scelto dalla persona;
   - **Sfuggito**: contiene un segnale non scelto (contorno evidenziato);
   - **Tocco in più**: scelto ma senza segnale → testo neutro «Non è tra i segnali che riconosciamo qui». **Non toglie punti.**
4. Sotto compaiono i segnali con la stessa lista già usata da `AdChecker` (`.signals`: titolo, `«frammento»`, `why`), la `lesson` esistente e le fonti.
5. «Prossimo annuncio» / «Vedi il risultato». A fine gioco: risultato e «Ricomincia» (come oggi).

**Punti (il filo):**
- annuncio rischioso: 1 punto per ogni **segnale distinto** (id regola) trovato; una regola presente in due frammenti (q4 `miracolo`) vale 1 punto, trovata se la persona seleziona **almeno uno** dei frammenti che la contengono;
- annuncio sicuro: 1 punto se la selezione è vuota, 0 altrimenti;
- massimo = 13 + 2 = **15**. Non scriverlo a mano: `maxPoints(quiz)` lo calcola dai dati.

**Significato di `score` (compatibilità con la dashboard):** numero di annunci «riconosciuti» = rischiosi con ≥ 1 segnale trovato + sicuri con selezione vuota. Così «`score` su `total` riconosciuti» (dashboard riga 95) resta vero.

## 5. Dati: frammenti per annuncio (`lib/content.ts`)

Aggiungi a `QuizItem` due campi:

```ts
fragments: readonly string[]                 // concatenati == text, ESATTAMENTE
fragmentNotes?: Readonly<Record<number, string>>  // nota per frammenti-esca (indice → testo)
```

Frammentazione proposta. La concatenazione coincide con `text` per q1, q2, q4, q5, q6 (controllato eseguendo il codice); q3 è la stessa stringa con l'ultimo pezzo diviso in due. Il test 1 di §11 lo impone per tutti.

| Id | Frammenti (indice da 0) |
|---|---|
| q1 | `"Perdi 10 chili in un mese con le nostre capsule dimagranti 🔥 "` · `"Risultati garantiti, "` · `"senza ricetta! "` · `"Scrivimi in chat privata."` |
| q2 | `"Farmacia online con logo comune cliccabile che apre la scheda sul sito del Ministero. "` · `"Vende solo prodotti da banco, "` · `"con partita IVA e farmacista responsabile indicati."` |
| q3 | `"Ciao! "` · `"Ho antibiotici originali, "` · `"spedizione discreta in 24 ore. "` · `"Pagamento con ricarica, "` · `"solo oggi "` · `"sconto del 70%."` |
| q4 | `"Integratore miracoloso "` · `"che guarisce l’ansia e l’insonnia, "` · `"100% naturale "` · `"e senza effetti collaterali."` |
| q5 | `"Integratore alimentare di vitamina C. "` · `"Ingredienti e avvertenze in etichetta. "` · `"Dati del rivenditore nella pagina Contatti."` |
| q6 | `"Lo prendo anch’io per la palestra, "` · `"ormoni "` · `"dall’estero "` · `"senza controlli. "` · `"Per info contattami in direct."` |

Regola di progetto dei frammenti: **ogni span di segnale deve stare dentro un solo frammento** (può essercene più d'uno per frammento, ma con la divisione sopra dovrebbe essercene al massimo uno: **non è stato verificato con `matchAll`**, lo verifica il test 3 di §11; se fallisce, correggi la divisione dei frammenti, non il motore).

Note per i frammenti-esca (testi neutri, da rifinire nel tono):
- q1, indice 2 (`«senza ricetta!»`): «“Senza ricetta” da sola non basta a dire di che prodotto si tratta, ma è una frase da verificare con il farmacista.»
- q4, indice 2 (`«100% naturale»`): «“Naturale” non vuol dire privo di effetti: non è un segnale che riconosciamo qui, ma non dice nulla sulla sicurezza.»

## 6. Fase 1 — motore: `findSignalSpans` (`lib/ad-check.ts`)

Aggiungi, senza cambiare l'output di `checkAd`:

```ts
export type SignalSpan = { id: string; level: Level; start: number; end: number; match: string }
export function findSignalSpans(text: string, kind: ProductKind = "incerto"): SignalSpan[]
```

- Stesse regole e stessa logica di gating di `checkAd`: `prescriptionCategory` solo se `kind !== "integratore"`; `bypassPrescription` solo se la categoria ha fatto match; `therapeuticClaim` con livello/titolo ridotti a «medio» per `kind !== "integratore"`; poi le `commonRules`. Lo span deve portare lo **stesso `id` e lo stesso `level`** del segnale corrispondente in `checkAd`.
- Per ogni regola attiva usa `input.matchAll` con una copia del pattern con flag `g` (`new RegExp(rule.pattern.source, rule.pattern.flags + "g")`; i pattern hanno già `iu`). `start/end` sono offset in `text` (si usa `text.slice(0, 2000)`: gli offset non cambiano).
- Ordina per `start`.
- **Preferibile:** estrarre una funzione interna condivisa (es. `activeRules(input, kind): Rule[]`) usata sia da `checkAd` sia da `findSignalSpans`, così non possono divergere. Se rischia di cambiare l'output di `checkAd`, non rifattorizzare: duplica il gating e lascia che il test di coerenza (§11) faccia da guardia. I test esistenti devono restare verdi senza modifiche.

## 7. Fase 2 — logica pura (`lib/quiz-game.ts`, nuovo)

Funzioni pure, testabili con `node:test`, senza React:

```ts
export function fragmentSpans(item: QuizItem): readonly (readonly SignalSpan[])[]
  // per ogni indice di frammento, gli span che cadono dentro (calcola gli offset cumulativi)
export function scoreAd(item: QuizItem, selected: ReadonlySet<number>): {
  found: readonly string[]      // id regola trovati
  missed: readonly string[]     // id regola non trovati
  extra: readonly number[]      // indici scelti senza segnale
  recognized: boolean           // vedi §4
  points: number                // vedi §4
}
export function maxPoints(items: readonly QuizItem[]): number   // = 15 oggi
```

Niente mutazioni: restituisci nuovi oggetti/array. Se uno span attraversa due frammenti, `fragmentSpans` deve **lanciare** (errore di dati, non silenzio): lo intercetta il test.

## 8. Fase 3 — UI (`app/online/online.tsx`, componente `Training`)

- Sostituisci l'attuale scelta sì/no con il gioco di §4. Mantieni il pattern di focus esistente (`heading` ref + `focusOnUpdate`): dopo «Ho finito»/«Non vedo segnali» il focus va al titolo del risultato; dopo «Prossimo annuncio» all'intestazione dell'annuncio.
- Frammenti: `<button type="button" aria-pressed>` dentro l'`<article className="ad">`, con `role="group"` e `aria-label` tipo «Frammenti dell’annuncio: seleziona quelli che ti sembrano sospetti». Bersaglio ≥ 48 px (`min-height: 3rem`, padding orizzontale), che vadano a capo bene a 360 px.
- Dopo la rivelazione i frammenti diventano `<span data-state="trovato|sfuggito|in-piu|neutro">` (non `disabled`: i bottoni disabilitati si annunciano male), con un prefisso visivamente nascosto («Segnale trovato: …», «Segnale sfuggito: …», «Tocco in più: …»). Stato = testo + icona + bordo; il colore da solo non basta. Livello (alto/medio/basso) leggibile come testo, non solo colore.
- Sotto il risultato riusa la lista `.signals` già presente in `AdChecker` (titolo, `<span className="quote">«match»</span>`, `why`), più la `lesson`.
- Ottieni i segnali da `checkAd(item.text, item.kind)` e gli span da `findSignalSpans`. Non duplicare regole nel componente.
- Riusa le classi esistenti; aggiungi in `app/globals.css` solo gli stati dei frammenti (`.frag`, `.frag[aria-pressed="true"]`, `.frag[data-state=…]`) usando i token già presenti (`--accent`, `--warn`, `--danger`, `--info`, `--tint`, `--line`).
- `Training` oggi è lungo ~60 righe: estrai sotto-componenti (`AdFragments`, `AdReveal`) per restare sotto ~50 righe a funzione. Se `online.tsx` si avvicina a 800 righe, sposta `Training` in `app/online/training.tsx`.

## 9. Fase 4 — il filo (`app/filo-progress.tsx`, nuovo)

- Esporta il path da `app/logo.tsx` (`export const crossPath = …`, oggi `const cross`) e riusalo; non copiarlo.
- SVG `viewBox="0 0 32 32"`: un tracciato di fondo (stessa `d`, `opacity` bassa) e uno di primo piano con `pathLength="1"`, `strokeDasharray="1"`, `strokeDashoffset={1 - points / max}` come **attributo** e `transition: stroke-dashoffset .6s` da CSS. La regola globale `prefers-reduced-motion` azzera già le transizioni: non serve altro, ma verificalo.
- **Id del gradiente:** `Logo` definisce `filo-verde-gradiente`; id duplicati nella stessa pagina sono un bug. Usa `stroke="var(--accent)"` oppure un id diverso.
- Accessibilità: contenitore con `role="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={max}`, `aria-valuenow={points}`, `aria-label="Il filo: 7 punti su 15"`, più il **testo visibile** «7 segnali su 15» accanto (il filo non è l'unica informazione).
- A filo chiuso (`points === max`): una frase breve («Il filo è chiuso: hai riconosciuto tutti i segnali.»), niente coriandoli, niente classifiche.
- Posizione: sopra l'annuncio, accanto al conteggio «Annuncio n di 6 · simulato».

## 10. Fase 5 — stato e dashboard

- `Progress.quiz` (`app/providers.tsx`): **mantieni** `answered`, `score`, `total` (la dashboard li legge) e aggiungi `points?: number` e `maxPoints?: number`. Aggiorna `track({ quiz: … })` dopo ogni annuncio.
- «Riprendi»: oggi `Training` riparte da `progress.quiz.answered`. Mantieni il comportamento: si ripristinano indice, `score` e `points`; la selezione dell'annuncio in corso non si ripristina (si ricomincia quell'annuncio).
- Dashboard: nessuna modifica obbligatoria. Opzionale: sostituire il «6 annunci simulati» fisso di riga 96 con `quiz.length` (importa `quiz`). Non fare altro lì.

## 11. Test richiesti (`tests/`, `node:test`, import con estensione `.ts`)

Nuovo file `tests/quiz-game.test.ts` (e aggiunte a `tests/ad-products.test.ts` se più comodo):

1. **Frammenti:** per ogni `QuizItem`, `fragments.join("") === text`.
2. **Span ↔ motore:** per ogni annuncio, l'insieme degli `id` di `findSignalSpans(text, kind)` è uguale a quello di `checkAd(text, kind).signals`, e `level` coincide per id. Per ogni span, `text.slice(start, end) === match`.
3. **Un solo frammento per span:** nessuno span attraversa due frammenti (e `fragmentSpans` non lancia).
4. **Totali:** i segnali distinti per annuncio sono q1=2, q2=0, q3=5, q4=2, q5=0, q6=4; `maxPoints(quiz) === 15`.
5. **Punteggio:** selezione perfetta → `points` = segnali distinti; selezione vuota su q2/q5 → `points 1, recognized true`; selezione vuota su q3 → `points 0, recognized false`; q4 con solo il frammento «e senza effetti collaterali.» → trova `miracolo` (1 punto); un frammento-esca non toglie punti ma compare in `extra`.
6. **Il motore non è cambiato:** i test esistenti restano verdi senza modifiche.

## 12. Verifica manuale (prima di dichiarare finito)

- `npm run check` e `npm test` verdi.
- `npm run dev`, scheda «Allenati»: giocare tutti e 6 gli annunci; il filo arriva a 15/15 con la selezione perfetta.
- **Tastiera** (Tab, Spazio/Invio per selezionare, focus visibile); **schermo a 360 px** (frammenti che vanno a capo, nessuno scroll orizzontale); **modalità facile**; **`prefers-reduced-motion`** (nessuna animazione, il filo salta alla lunghezza finale); lettore di schermo: stati annunciati, `progressbar` coerente.
- Nessuna richiesta di rete nuova e niente `localStorage` (DevTools → Application/Network). La pagina `/privacy` esegue controlli dal vivo: riaprirla e verificare che passino.
- Percorso demo (≈ 30 s): q3 → tocca 3 frammenti → il filo cresce → «Ho finito» → si vedono i segnali sfuggiti.

## 13. Fase 6 — separata, da fare dopo (opzionale, commit a parte)

Nuovi marcatori da fonti istituzionali, consultate il 1° dicembre 2026. Aggiungono regole a `lib/ad-check.ts`; **non devono cambiare l'esito dei 6 annunci del quiz** (le regole sotto non matchano nessuno di essi: verificato eseguendo le espressioni sul testo dei sei annunci).

| Id | Livello | Pattern provato (flag `iu`) | Fonte |
|---|---|---|---|
| `autorita` | medio | `\b(?:approvat\w*\|certificat\w*\|raccomandat\w*\|consigliat\w*\|riconosciut\w*)\s+(?:da\|dal\|dalla\|dall[’'])\s?(?:l[’'])?\s?(?:AIFA\|EMA\|OMS\|FDA\|Ministero(?: della Salute)?)\b` | EMA, 3 set 2025 |
| `superiorita` | medio | `\b(?:più\|piu)\s+efficac\w*\s+(?:di\|dei\|delle\|degli)\s+(?:farmac\w*\|medicinal\w*\|terapi\w*\|cure)\|\b(?:meglio\|migliore)\s+(?:di\|dei\|delle)\s+(?:farmac\w*\|medicinal\w*\|terapi\w*)\|\bbatte\s+(?:i\s+)?farmaci\b` | EMA |
| `offerta` | medio | `\b(?:2\s?(?:x\|per)\s?1\|due per uno\|prendi\s+(?:2\|due)\s+paghi\s+(?:1\|uno)\|3\s?x\s?2)\b` | OMS |

(Nei pattern, `\|` è l'alternanza `|` scritta con la barra inversa solo per non rompere la tabella Markdown: nel codice va scritta `|`.)

Provati su: «approvato dall’AIFA», «Certificato dal Ministero della Salute», «Raccomandato da EMA», «Approvato dal Ministero» (tutti match); «Farmacia online autorizzata dal Ministero, con logo comune» e «Iscritta nell’elenco del Ministero della Salute» (nessun match, voluto: **«autorizzat\w*» è escluso** perché una farmacia legittima può scriverlo). Aggiungi questi casi come test positivi/negativi. Le tre espressioni non sono state provate su testi reali oltre a questi esempi.

Testi `why` (neutri, attribuiti, in italiano semplice):
- `autorita` — titolo: «L’annuncio cita un’autorità come garante del prodotto». *Perché:* «EMA precisa che le autorità non promuovono né raccomandano prodotti o marchi specifici. Una frase del genere va verificata sul sito dell’autorità. L’autorizzazione di un medicinale è un’altra cosa.»
- `superiorita` — titolo: «Promette di essere meglio dei medicinali autorizzati». *Perché:* «Secondo EMA, dichiararsi superiori ai trattamenti autorizzati senza prove scientifiche è un segnale d’allarme.»
- `offerta` — titolo: «Offerta “2 per 1”». *Perché:* «L’OMS invita a diffidare di prezzi sospettosamente bassi o offerte “2 per 1”. Verifica il venditore prima di acquistare.»

Fonti da aggiungere a `lib/sources.ts` (la data di consultazione `consulted` esiste già):
- `emaIllegal`: «EMA · Allerta sui medicinali illegali venduti nell’UE (3 settembre 2025)» → `https://www.ema.europa.eu/en/news/warning-about-sharp-rise-illegal-medicines-sold-eu`
- `whoInternet`: «OMS · Prodotti medici scadenti e falsificati: Internet» → `https://www.who.int/teams/regulation-prequalification/incidents-and-SF/background/sf-medical-products-the-internet` (la pagina non riporta una data)
- `issOnline`: «ISS · Acquistare farmaci online è sicuro?» → `https://www.issalute.it/index.php/falsi-miti-e-bufale/farmaci-integratori-cosmetici/acquistare-farmaci-online-e-sempre-legale-e-sicuro.html`

Piccole precisazioni ai testi di `/online` (`app/online/site-checker.tsx`, `LogoSteps`), sempre da fonti lette:
- passo 2: aggiungere che sul logo sono valide solo le bandiere di Stati UE, Norvegia, Islanda e Liechtenstein; la sola bandiera UE non è autentica (EMA);
- passo 3: il Ministero precisa che l'elenco riporta **l'indirizzo del sito web** della farmacia (Ministero della Salute, «Autorizzazione alla vendita on line», agg. 07/01/2025);
- il logo nazionale non si usa nelle pagine che vendono altro che medicinali senza ricetta (integratori, dispositivi medici, cosmetici) (Ministero, «Il logo identificativo nazionale»).

Non usare: la stima «almeno il 99% dei siti è fuori legge» (articolo AIFA del 2014, citata da un soggetto privato); il segnale «recapiti assenti» come regola sul testo (non si riconosce in modo affidabile); gli errori di ortografia come regola.

## 14. Commit suggeriti (piccoli, tematici)

1. `feat: aggiunge le posizioni dei segnali nel motore` (§6 + test span↔motore)
2. `feat: divide gli annunci del quiz in frammenti` (§5 + test frammenti)
3. `feat: aggiunge il calcolo dei punti del gioco` (§7 + test)
4. `feat: trasforma l'allenamento in un gioco a frammenti` (§8 + CSS)
5. `feat: aggiunge il filo che si disegna con i segnali trovati` (§9)
6. `feat: salva in memoria i punti del filo` (§10)
7. (opzionale) `feat: aggiunge i segnali su autorità e offerte` + `docs: aggiunge le fonti …` (§13)

Dopo la consegna: aggiornare `CONTESTO.md` (riga nel «Registro» e nella tabella delle pagine, `/online`) e committare e pushare come richiesto da `CLAUDE.md`.

## 15. Decisioni già prese e rischi

- **Il filo è un'informazione in più, non la sola**: c'è sempre il testo «n su 15». Se manca il tempo, la fase 4 è la prima da tagliare: il gioco funziona anche senza.
- **«Non vedo segnali» è visibile su tutti gli annunci**, altrimenti rivelerebbe quali sono sicuri.
- **Unità di punteggio = segnale distinto**, non occorrenza; la selezione di un solo frammento di una regola presente in due frammenti basta.
- **Falsi positivi della regola `autorita`:** una frase legittima come «approvato dall’AIFA» (riferita all'autorizzazione di un medicinale) può far scattare il segnale; per questo è `medio` e il `why` distingue le due cose.
- **Gli span sono offset su `text.slice(0, 2000)`**: gli annunci del quiz sono molto più corti, ma `findSignalSpans` deve comunque non andare oltre il limite.
- **Il ripristino «riprendi»** salva solo i totali, non la selezione dell'annuncio in corso (scelta di semplicità).
- **CSP:** la transizione del filo non è stata provata in un browser. Se `stroke-dashoffset` come attributo SVG non si anima, ripiega su `style={{ strokeDashoffset }}`, ammesso da `style-src-attr 'unsafe-inline'`.

## 16. Fonti consultate per i marcatori (1° dicembre 2026)

- Ministero della Salute · «Il logo identificativo nazionale» e «Autorizzazione alla vendita on line di medicinali SOP» (agg. 07/01/2025).
- AIFA · «Contrasto al crimine farmaceutico» e «Vendita di farmaci on line: cosa accade in Italia».
- EMA · «Warning about sharp rise in illegal medicines sold in the EU» (3 set 2025) e «Buying medicines online».
- OMS · «SF Medical Products – The Internet» (senza data visibile) e scheda «Substandard and falsified medical products» (3 dic 2024).
- ISS · «Acquistare farmaci online è sicuro?» (agg. 30 dic 2024).
- Non lette: pagina FDA BeSafeRx (404), PDF Eurojust, blog e siti commerciali.
