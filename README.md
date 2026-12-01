# Filo Verde

**Il filo che ti accompagna fino alla cura.** Beautiful Hack 2026 · Hackathon 1 «Cure più veloci e sicure» · risponde a entrambe le challenge: *Ultimo Miglio* e *Farmaci Online Sicuri*.

La distanza tra una cura e chi ne ha bisogno ha due facce: **arrivare alla cura** (studi clinici, centri, documenti, attese) e **non perdersi online**, dove sei annunci illeciti su dieci non vengono riconosciuti. Filo Verde accompagna in entrambe, con fonti ufficiali e parole semplici. Accanto al medico, mai al suo posto.

## Cosa fa

### Arrivare alla cura (Ultimo Miglio)
- **Studi aperti in tempo reale**: dati dal registro pubblico ClinicalTrials.gov. Mostra gli studi in reclutamento in Italia, i centri nella regione scelta e il confronto con 5 paesi europei. Le fasi sono spiegate in parole semplici.
- **Le tappe di una cura**: dalla ricerca alla visita, passando per EMA, AIFA e le 21 sanità regionali, e i canali legali di accesso anticipato.
- **Curarsi lontano da casa**: checklist dei documenti, cure fuori regione e nell’UE, **promemoria delle scadenze** (piano terapeutico, esenzioni, dispositivi) da aggiungere al calendario con un file .ics generato sul dispositivo.
- **Scheda per il medico**: ogni elemento ha «Chiedi al medico». Le domande scelte formano una scheda che si può modificare e stampare.

### Comprare sicuro online (Farmaci Online Sicuri)
- **Controlla un annuncio**: si incolla il testo di un post o di un messaggio. Un motore di regole spiegabili riconosce i segnali d’allarme («senza ricetta», chat private, pagamenti non tracciabili, sconti fuori misura…) senza mai giudicare il venditore.
- **Verifica un sito**: confronto con un elenco simulato (nessun sito reale viene giudicato) e i 3 passi per riconoscere il logo comune sul sito del Ministero.
- **Allenati**: 6 annunci simulati per imparare a riconoscere i segnali, pensato per giovani e famiglie.

### Per i medici
I tre canali di accesso precoce (Legge 648/1996, uso compassionevole, Fondo AIFA 5%) presentati come checklist da spuntare, con documenti e contatti. La valutazione clinica resta del medico.

## Accessibilità
- **Modalità facile**: testo più grande del 40% e meno dettagli.
- **«Ascolta»** su ogni contenuto: sintesi vocale del browser, nessun audio lascia il dispositivo.
- **Glossario** integrato per le parole difficili.
- Carattere Atkinson Hyperlegible, pulsanti da almeno 48 px, contrasto alto, navigazione da tastiera, movimento ridotto rispettato.

## Privacy e sicurezza
- Nessuna registrazione, nessun cookie, nessun tracciamento, nessun dato salvato nel browser.
- Al registro degli studi arriva solo il nome inglese di una patologia, scelta da un elenco chiuso: il testo libero dell’utente non esce mai dal dispositivo.
- Content Security Policy con nonce casuale per ogni richiesta, anti-iframe, nosniff, no-referrer, permessi del browser disattivati.
- Pagina `/privacy` con controlli eseguiti dal vivo nel browser di chi la guarda.

## Regole del bando
Non commerciale. Nessun marchio né nome commerciale: dagli studi si mostrano fase, centri e identificativo, non titoli o promotori. Nessuna diagnosi: i sintomi non vengono interpretati. Nessun intervento sui farmaci. Solo dati aperti (ClinicalTrials.gov) o sintetici, dichiarati come tali. Rimandi a medico, farmacista, SSN e 112 in ogni pagina.

## Tecnologie
Next.js 16 (App Router), React 19, TypeScript, CSS senza framework, icone Lucide, API pubblica ClinicalTrials.gov v2 con cache di un’ora e un’istantanea datata come riserva se la rete non risponde, test con `node:test`.

## Avvio

```sh
npm install
npm run dev        # http://127.0.0.1:3200
npm test           # test di logica: segnali d’allarme, calendario, domini, studi
npm run build && npm start
```

Per aggiornare l’istantanea dei dati pubblici: `node --experimental-strip-types scripts/snapshot.ts`.

## Licenza
[PolyForm Noncommercial 1.0.0](LICENSE.md): uso libero, escluso quello commerciale.
