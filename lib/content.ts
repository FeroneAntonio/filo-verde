import type { SourceId } from "./sources"

/** Documenti da portare quando ci si cura lontano da casa. Informazioni generali: i dettagli dipendono da Regione e ASL. */
export const travelDocuments: { id: string; title: string; plain: string; when?: string }[] = [
  { id: "tessera", title: "Tessera sanitaria", plain: "Sul retro c’è la tessera europea (TEAM), utile anche nei paesi dell’Unione." },
  { id: "documento", title: "Documento d’identità", plain: "Carta d’identità o passaporto in corso di validità." },
  { id: "impegnativa", title: "Impegnativa o ricetta del medico", plain: "Anche elettronica: basta il codice NRE che trovi sul promemoria." },
  { id: "piano", title: "Piano terapeutico", plain: "Se la tua cura lo prevede. Controlla la data di scadenza.", when: "scadenza" },
  { id: "esenzione", title: "Attestato di esenzione", plain: "Se hai un’esenzione per patologia, porta il numero o l’attestato.", when: "scadenza" },
  { id: "relazione", title: "Relazione clinica ed esami recenti", plain: "Una sintesi del tuo medico e gli ultimi esami, anche su chiavetta." },
  { id: "appuntamento", title: "Conferma dell’appuntamento", plain: "Con indirizzo del reparto e un numero di telefono del centro." },
]

export const travelSteps: { title: string; plain: string }[] = [
  { title: "Fuori dalla tua regione", plain: "Le cure del SSN valgono in tutta Italia. Per rimborsi di viaggio o alloggio, le regole cambiano da Regione a Regione: chiedi alla tua ASL prima di partire." },
  { title: "In un altro paese dell’UE", plain: "Per una cura programmata all’estero serve di solito l’autorizzazione preventiva della tua ASL (modulo S2). Chiedila prima di prenotare." },
  { title: "Le associazioni pazienti", plain: "Molte associazioni aiutano con alloggi vicini ai centri e informazioni pratiche. Chiedi al centro di cura." },
]

export const reminderKinds = ["Rinnovo del piano terapeutico", "Rinnovo dell’esenzione", "Ritiro della ricetta", "Visita di controllo", "Rinnovo dei dispositivi (sensori, microinfusore)"] as const

/** Glossario in parole semplici. */
export const glossary: Record<string, string> = {
  "Studio clinico": "Una ricerca su persone volontarie per capire se una cura è sicura e funziona. Partecipare è sempre una scelta, da valutare con il medico.",
  "Fase": "Le tappe di uno studio: la fase 1 controlla la sicurezza, la 2 se funziona, la 3 la confronta con le cure che esistono già.",
  "In reclutamento": "Lo studio sta cercando partecipanti. Non significa che tu possa partecipare: lo decide il centro con il tuo medico.",
  "EMA": "L’agenzia europea che valuta se un medicinale è sicuro ed efficace.",
  "AIFA": "L’agenzia italiana del farmaco: decide se e come un medicinale è a carico del Servizio Sanitario Nazionale.",
  "SSN": "Il Servizio Sanitario Nazionale: le cure pubbliche, uguali in tutta Italia.",
  "ASL": "L’Azienda sanitaria del tuo territorio: è lo sportello per esenzioni, autorizzazioni e rimborsi.",
  "Piano terapeutico": "Un documento dello specialista che autorizza alcune cure o dispositivi per un periodo. Va rinnovato prima che scada.",
  "Farmaco SOP/OTC": "Medicinali senza obbligo di ricetta: sono gli unici che in Italia si possono comprare online.",
  "Logo comune": "Il bollino europeo che le farmacie online autorizzate devono mostrare. Cliccandolo si arriva al sito del Ministero della Salute.",
}

/** Annunci simulati per l'allenamento. Nessun riferimento a venditori, prodotti o marchi reali. */
export type QuizItem = { id: string; channel: string; text: string; risky: boolean; lesson: string }
export const quiz: QuizItem[] = [
  { id: "q1", channel: "Post sui social", risky: true,
    text: "Perdi 10 chili in un mese con le nostre capsule dimagranti 🔥 Risultati garantiti, senza ricetta! Scrivimi su WhatsApp.",
    lesson: "Tre segnali insieme: niente ricetta, promessa garantita, acquisto in chat privata." },
  { id: "q2", channel: "Sito di una farmacia", risky: false,
    text: "Farmacia online con logo comune cliccabile che apre la scheda sul sito del Ministero. Vende solo prodotti da banco, con partita IVA e farmacista responsabile indicati.",
    lesson: "È così che si presenta un venditore autorizzato: logo comune che rimanda a salute.gov.it e solo medicinali senza ricetta." },
  { id: "q3", channel: "Messaggio privato", risky: true,
    text: "Ciao! Ho antibiotici originali, spedizione discreta in 24 ore. Pagamento con ricarica, solo oggi sconto del 70%.",
    lesson: "Antibiotici senza ricetta, spedizione «discreta», ricarica e fretta: un canale da evitare." },
  { id: "q4", channel: "Annuncio online", risky: true,
    text: "Integratore miracoloso che guarisce l’ansia e l’insonnia, 100% naturale e senza effetti collaterali.",
    lesson: "Nessun prodotto «guarisce» o è «senza effetti collaterali». Per ansia e sonno parla con il medico." },
  { id: "q5", channel: "Newsletter della farmacia", risky: false,
    text: "Promemoria: in farmacia è disponibile la campagna antinfluenzale. Prenota con il tuo farmacista o chiedi al medico di famiglia.",
    lesson: "Un’informazione che ti rimanda al farmacista e al medico, senza vendere nulla in chat." },
  { id: "q6", channel: "Commento sotto un video", risky: true,
    text: "Lo prendo anch’io per la palestra, ormoni dall’estero senza controlli. Per info contattami in direct.",
    lesson: "Ormoni senza ricetta, provenienza sconosciuta e acquisto in privato: rischi seri per la salute." },
]

/** Elenco SIMULATO per la demo: nessun sito reale viene giudicato. */
export const demoDomains = ["farmacia-demo.test", "negozio-demo.test", "archivio-demo.test"] as const
export type DomainResult = "match" | "absent" | "unavailable" | "unsupported" | "invalid"

export function checkDomain(input: string): DomainResult {
  const value = input.trim()
  if (!value || value.length > 512 || /[\s\\<>"']/u.test(value)) return "invalid"
  let url: URL
  try { url = new URL(/^https?:\/\//iu.test(value) ? value : `https://${value}`) } catch { return "invalid" }
  if (url.username || url.password || url.port || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/u.test(url.hostname)) return "invalid"
  switch (url.hostname.replace(/^www\./u, "")) {
    case demoDomains[0]: return "match"
    case demoDomains[1]: return "absent"
    case demoDomains[2]: return "unavailable"
    default: return "unsupported"
  }
}

/** Canali di accesso precoce per l'area medico: procedure sintetiche, fa fede il testo AIFA vigente. */
export type Channel = { id: string; title: string; law: string; source: SourceId; when: string; steps: string[]; documents: string[]; contacts: string[] }
export const channels: Channel[] = [
  { id: "l648", title: "Legge 648/1996", law: "Elenco AIFA dei medicinali erogabili a carico del SSN", source: "law648",
    when: "Medicinale presente nell’elenco AIFA per quell’indicazione, in assenza di alternative valide.",
    steps: ["Verifica che principio attivo e indicazione siano nell’elenco AIFA vigente.", "Controlla criteri, durata e piano di monitoraggio del provvedimento.", "Concorda con la farmacia ospedaliera la richiesta e la raccolta dei dati."],
    documents: ["Prescrizione dello specialista", "Consenso informato", "Scheda di monitoraggio"], contacts: ["Farmacia ospedaliera", "Direzione sanitaria"] },
  { id: "compassionevole", title: "Uso compassionevole", law: "DM 7 settembre 2017", source: "compassionate",
    when: "Medicinale in sperimentazione o in attesa di autorizzazione, per malattie gravi o rare senza alternative valide.",
    steps: ["Verifica i requisiti e l’assenza di alternative terapeutiche valide.", "Distingui tra programma già attivo e richiesta nominale per il singolo paziente.", "Chiedi la fornitura all’azienda titolare e sottoponi la richiesta al Comitato Etico.", "Comunica l’avvio secondo le modalità AIFA."],
    documents: ["Relazione clinica motivata", "Consenso informato", "Disponibilità alla fornitura", "Parere del Comitato Etico"], contacts: ["Comitato Etico territoriale", "Farmacia ospedaliera"] },
  { id: "fondo5", title: "Fondo AIFA 5%", law: "Art. 48 L. 326/2003", source: "fund",
    when: "Malattie rare o condizioni gravi, medicinali non ancora disponibili.",
    steps: ["Verifica i criteri del Fondo sul sito AIFA.", "La struttura predispone la richiesta con la documentazione clinica.", "Invia ad AIFA secondo le modalità pubblicate."],
    documents: ["Relazione clinica", "Richiesta della struttura", "Stima del costo"], contacts: ["Direzione sanitaria", "AIFA"] },
]
