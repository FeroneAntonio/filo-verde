type Association = {
  id: string
  name: string
  city: string
  region: string
  label: string
  areaOnly: true
  source: { label: string; href: string }
}

const runts = "https://servizi.lavoro.gov.it/runts/it-it/Lista-enti"

// Iscrizioni incrociate con l’elenco RUNTS del 1° dicembre 2026.
// I punti indicano il comune o l’area servita. I recapiti sono nelle fonti pubbliche.
export const slaAssociations = [
  { id: "aisla", name: "AISLA APS", city: "Milano", region: "Lombardia", label: "Rete nazionale · Ascolto e orientamento", areaOnly: true,
    source: { label: "AISLA · Contatti e centro di ascolto", href: "https://www.aisla.it/contatti/" } },
  { id: "aisla-napoli", name: "AISLA · Napoli", city: "Napoli", region: "Campania", label: "Rete territoriale AISLA", areaOnly: true,
    source: { label: "AISLA · Referenti in Campania", href: "https://www.aisla.it/dove-siamo/campania/" } },
  { id: "aisla-bari", name: "AISLA · Bari", city: "Bari", region: "Puglia", label: "Rete territoriale AISLA", areaOnly: true,
    source: { label: "AISLA · Referenti in Puglia", href: "https://www.aisla.it/dove-siamo/puglia/" } },
  { id: "asla", name: "ASLA APS", city: "Vigodarzere", region: "Veneto", label: "Sostegno a persone e famiglie", areaOnly: true,
    source: { label: "ASLA · Contatti", href: "https://associazioneasla.org/contatti/" } },
  { id: "conslancio", name: "conSLAncio ETS", city: "Terracina", region: "Lazio", label: "Supporto e progetti sulla SLA", areaOnly: true,
    source: { label: "conSLAncio · Progetti e contatti", href: "https://www.conslancio.it/" } },
  { id: "viva-la-vita-roma", name: "Viva la Vita ODV ETS", city: "Roma", region: "Lazio", label: "Rete di persone con SLA e familiari", areaOnly: true,
    source: { label: "Viva la Vita · Sito dell’associazione", href: "https://www.wlavita.org/" } },
  { id: "insieme-si-puo", name: "Associazione Sarda SLA · Insieme si può ODV", city: "Cagliari", region: "Sardegna", label: "Sostegno a persone e famiglie", areaOnly: true,
    source: { label: "Ministero del Lavoro · Elenco degli enti iscritti al RUNTS", href: runts } },
  { id: "cuore-impavido", name: "Con Cuore Impavido · Associazione SLA ODV", city: "Matera", region: "Basilicata", label: "Associazione territoriale per la SLA", areaOnly: true,
    source: { label: "Ministero del Lavoro · Elenco degli enti iscritti al RUNTS", href: runts } },
  { id: "arisla", name: "Fondazione AriSLA ETS", city: "Milano", region: "Lombardia", label: "Ricerca scientifica sulla SLA", areaOnly: true,
    source: { label: "AriSLA · La fondazione e le attività", href: "https://www.arisla.org/home-page-arisla/chi-siamo-2/fondazione-arisla/" } },
  { id: "icomm", name: "ICOMM ETS · Associazione Giorgio Recchia", city: "Roma", region: "Lazio", label: "Ricerca sulla SLA e sulle malattie del motoneurone", areaOnly: true,
    source: { label: "ICOMM · Chi siamo", href: "https://www.icomm-onlus.it/chi-siamo/" } },
] as const satisfies readonly Association[]
