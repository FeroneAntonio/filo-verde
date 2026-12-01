# Filo Verde · Contesto operativo

Filo Verde è il prototipo di **Beautiful Hack 2026**, Hackathon 1 «Cure più veloci e sicure». Risponde a due challenge: orientare le persone verso registri, centri e servizi e aiutare a riconoscere segnali d’allarme nell’acquisto online di medicinali.

## Vincoli del progetto

- Codice scritto durante l’hackathon, repository pubblico e licenza PolyForm Noncommercial 1.0.0. I dati mantengono le condizioni delle singole fonti.
- Fonti ufficiali e dati sintetici dichiarati. Gli esempi di siti e annunci sono simulati. Il prodotto evita nomi commerciali, promotori degli studi e contenuti promozionali.
- Il sito orienta a fonti e servizi. Diagnosi, scelta delle cure e valutazione per la partecipazione a uno studio spettano ai professionisti e ai centri.
- La vista pubblica è per pazienti e caregiver. La vista specialistica è oggi un’anteprima. Per attivare accessi differenziati vanno definiti dati, funzioni e permessi per ruolo secondo la normativa vigente.
- Commit in italiano, senza attribuzioni automatiche ad assistenti. Conserva solo informazioni pubbliche rilevanti per il progetto nei documenti della repository.

## Flussi dell’app

| Pagina | Funzione |
|---|---|
| `/cura` | Ricerca nel catalogo per nome, codice, sinonimo o sigla. Il diabete di tipo 1 apre il percorso in evidenza. |
| `/voce/[id]` | Fonte, data, eventuale definizione e studi associati da uno snapshot datato. Principi attivi ed EMA sono consultabili come nomenclatura. |
| `/cura?scheda=diabete-1` | Scheda guidata, studi dal registro, regione facoltativa, ASL, documenti, promemoria e domande da aggiungere alla scheda per il medico. |
| `/online` | Controllo locale degli annunci per medicinali, integratori o categoria non chiara. Verifica dei siti nel registro del Ministero o nei registri UE, demo IT/UE con domini fittizi e quiz sui segnali d’allarme. |
| `/medico` | Anteprima delle checklist di accesso precoce e spiegazione dei futuri accessi per ruolo. |
| `/privacy` | Verifiche nel browser e descrizione di quali dati restano sul dispositivo o arrivano al server. |

## Dati e privacy

- Il catalogo compresso e le note di attribuzione sono in `data/fonte/`. `npm run catalog` genera gli indici in `data/derived/`; sviluppo, build e test lo fanno automaticamente. Gli indici restano sul server.
- Le API `/api/cerca`, `/api/asl` e `/api/studi` usano POST. Il testo cercato non entra nelle URL. Al registro esterno si inviano soltanto termini predefiniti. Se il registro non risponde, si mostra un’istantanea con la sua data.
- Per gli studi distingui stato complessivo e stato della sede. Se lo stato della sede manca, indicalo. Mantieni i riferimenti AIFA come documentazione, senza ricavare elenchi di trattamenti suggeriti.
- Per i riferimenti ASL separa l’anno della corrispondenza comune–ASL dall’anno dei recapiti. Un comune può avere più ASL, come Roma.
- Testo degli annunci, domande salvate nella scheda e promemoria rimangono nel browser. Modalità facile e scheda sono in memoria.
- Gli indicatori di screening con verifica primaria pendente restano fuori dalle schermate pubbliche.

## Sviluppo e verifica

Node.js 24. Esegui `npm ci`, `npm run check`, `npm test` e `npm run build`. Per lo sviluppo usa `npm run dev` sulla porta 3200. In produzione `npm start` usa `PORT` oppure la porta 3000. Verifica navigazione da tastiera, schermi stretti e modalità facile.

## Demo

Cerca «diabete tipo 1», apri gli studi e i riferimenti ASL, crea un promemoria e aggiungi una domanda alla scheda. Cerca poi «Malattia di Alexander» per mostrare una voce senza percorso editoriale. Chiudi con un annuncio sintetico, il quiz e i controlli privacy. Nei materiali di presentazione usa la build di Filo Verde.
