# Filo Verde

**Il filo che ti accompagna fino alla cura.** Beautiful Hack 2026 · Hackathon 1 «Cure più veloci e sicure» · risponde a entrambe le challenge: *Ultimo Miglio* e *Farmaci Online Sicuri*.

La distanza tra una cura e chi ne ha bisogno ha due facce: **arrivare alla cura** (studi clinici, centri, documenti, attese) e **non perdersi online**, dove sei annunci illeciti su dieci non vengono riconosciuti. Filo Verde accompagna in entrambe, con fonti ufficiali e parole semplici. Accanto al medico, mai al suo posto.

## Cosa fa

### Arrivare alla cura (Ultimo Miglio)
- **Catalogo delle fonti sanitarie**: ricerca per nome, codice, sigla o sinonimo, con filtri e pagine voce che riportano fonte e data. Il diabete di tipo 1 apre il percorso guidato.
- **Trova la tua ASL**: per comune, con il riferimento ai municipi dove necessario. Le corrispondenze ministeriali sono del 2024 e i recapiti del 2026.
- **Studi aperti in tempo reale**: dati dal registro pubblico ClinicalTrials.gov. Mostra gli studi in reclutamento in Italia, i centri nella regione scelta e il confronto con 5 paesi europei. Le fasi sono spiegate in parole semplici.
- **Le tappe di una cura**: dalla ricerca alla visita, passando per EMA, AIFA e le 21 sanità regionali, e i canali legali di accesso anticipato.
- **Curarsi lontano da casa**: checklist dei documenti, cure fuori regione e nell’UE, **promemoria delle scadenze** (piano terapeutico, esenzioni, dispositivi) da aggiungere al calendario con un file .ics generato sul dispositivo.
- **Scheda per il medico**: ogni elemento ha «Chiedi al medico». Le domande scelte formano una scheda che si può modificare e stampare.

### Comprare sicuro online (Farmaci Online Sicuri)
- **Controlla un annuncio**: si incolla il testo di un post o di un messaggio. Il motore distingue la categoria dichiarata: medicinale, integratore alimentare o prodotto non chiaro. Segnala ricette aggirate, promesse di cura, ordini in chat e altri elementi da verificare.
- **Verifica un sito**: accesso al registro del Ministero della Salute e ai registri nazionali UE tramite EMA. La demo separata usa indirizzi riservati `.test` e distingue presenza simulata in Italia, presenza simulata in un altro Stato UE e assenza dagli elenchi di prova.
- **Allenati**: 6 annunci simulati per imparare a riconoscere i segnali, pensato per giovani e famiglie.

### Vista pubblica e vista specialistica
La vista pubblica per pazienti e caregiver offre spiegazioni, orientamento ai servizi e riferimenti ai registri degli studi. La vista specialistica per medici e operatori autorizzati prevede documentazione, procedure e maggiori dettagli sugli studi. Nel prototipo è un’anteprima pubblica. Prima di attivare accessi differenziati, il progetto definirà contenuti, funzioni e permessi per ruolo in base alla normativa vigente.

Nell’anteprima, i tre canali di accesso precoce (Legge 648/1996, uso compassionevole, Fondo AIFA 5%) sono presentati come checklist da spuntare, con documenti e contatti. La valutazione clinica resta del medico.

Il Fascicolo Sanitario Elettronico è operativo e il suo potenziamento è ancora in attuazione. Filo Verde offre orientamento ai servizi come strumento autonomo. [Ministero della Salute, attuazione del FSE](https://www.salute.gov.it/portale/pnrrsalute/dettaglioContenutiPNRRSalute.jsp?area=PNRR-Salute&id=5879&lingua=italiano&menu=investimenti)

## Accessibilità
- **Modalità facile**: testo più grande e meno dettagli.
- **«Ascolta»** sui contenuti quando il browser dispone di una voce italiana locale. La lettura avviene sul dispositivo.
- **Glossario** integrato per le parole difficili.
- Carattere Atkinson Hyperlegible, pulsanti da almeno 48 px, contrasto alto, navigazione da tastiera, movimento ridotto rispettato.

## Privacy e sicurezza
- Nessuna registrazione, nessun cookie, nessun tracciamento, nessun dato salvato nel browser.
- Le ricerche nel catalogo e dei comuni sono inviate via POST al server di Filo Verde. L’app non registra il testo delle ricerche. Il testo degli annunci viene elaborato sul dispositivo. Al registro degli studi arriva solo un termine da un elenco chiuso.
- Content Security Policy con nonce casuale per ogni richiesta, anti-iframe, nosniff, no-referrer, permessi del browser disattivati.
- Pagina `/privacy` con controlli eseguiti dal vivo nel browser di chi la guarda.

## Regole del bando
Non commerciale. Nessun marchio né nome commerciale: dagli studi si mostrano fase, centri e identificativo, non titoli o promotori. Nessuna diagnosi: i sintomi non vengono interpretati. Nessun intervento sui farmaci. Solo dati aperti (ClinicalTrials.gov) o sintetici, dichiarati come tali. Rimandi a medico, farmacista, SSN e 112 in ogni pagina.

## Tecnologie integrate

- **ClinicalTrials.gov API v2** alimenta gli studi in reclutamento e il confronto tra paesi. In caso di timeout o limite di richieste, l’app legge l’istantanea locale e ne mostra data e fonte. [Documentazione del registro](https://clinicaltrials.gov/data-api/api)
- **Classificazioni e registri istituzionali** alimentano un unico indice interrogabile per nome, codice, sigla e sinonimo. Include ICD‑11 OMS, Orphanet, ISSalute, ICD‑10 Istat e nomenclature AIFA ed EMA. Il percorso ASL usa i dati ministeriali su comuni e recapiti. [Fonti e condizioni dei dati](data/fonte/catalogo-2026-12-01-note.md)
- **iCalendar (RFC 5545)** permette di importare scadenze e avvisi nel proprio calendario. Il browser genera il file `.ics` sul dispositivo. [Standard IETF](https://www.rfc-editor.org/rfc/rfc5545)
- **Web Speech API** dà voce ai testi usando la sintesi italiana locale, quando disponibile. [Specifiche Web Speech API](https://webaudio.github.io/web-speech-api/#dom-speechsynthesisvoice-localservice)

La piattaforma usa Next.js 16 (App Router), React 19, TypeScript, CSS, Lucide e `node:test`.

## Avvio

Usa Node.js 24 e il lockfile del progetto.

```sh
npm ci
npm run dev        # http://127.0.0.1:3200
npm test           # test di logica: segnali d’allarme, calendario, domini, studi
npm run build && npm start # http://127.0.0.1:3000
```

In produzione, `npm start` ascolta sulla porta `PORT` se definita, altrimenti sulla 3000. Dietro un reverse proxy, configura TLS sulla URL pubblica. Il progetto usa le API server di Next.js e richiede un runtime Node.js.

Atkinson Hyperlegible è incluso in `app/fonts/` con licenza SIL Open Font License. Next.js scarica Bricolage Grotesque da Google Fonts durante la build e lo serve dal dominio del sito.

Gli indici locali vengono generati da `data/fonte/` prima di avvio in sviluppo, build e test. Per rigenerarli a mano, esegui `npm run catalog`. I dati mantengono le condizioni delle singole fonti.

Per aggiornare l’istantanea dei dati pubblici: `npm run snapshot`.

## Licenza
[PolyForm Noncommercial 1.0.0](LICENSE.md): uso libero, escluso quello commerciale.
