/**
 * Adattatore per l'API pubblica v2 di ClinicalTrials.gov.
 * Si interroga SOLO con termini scelti da un elenco chiuso (mai testo libero dell'utente):
 * nessun dato personale lascia Filo Verde. Titoli e promotori non vengono mostrati, per non esporre
 * nomi commerciali o aziende (regola 2 del bando): si mostrano fase, tipo di studio, centri e link alla scheda ufficiale.
 */
export type Phase = "EARLY_PHASE1" | "PHASE1" | "PHASE2" | "PHASE3" | "PHASE4" | "NA"
export type Centre = { facility: string; city: string; country: string; recruiting: boolean; status?: string }
export type Study = { id: string; phases: Phase[]; type: "INTERVENTIONAL" | "OBSERVATIONAL" | string; start?: string; centres: Centre[] }
export type TrialReport = {
  condition: string
  fetchedAt: string
  live: boolean
  italy: Study[]
  italyTotal: number
  europe: { country: string; italian: string; total: number }[]
}

const API = "https://clinicaltrials.gov/api/v2/studies"
const FIELDS = "NCTId,Phase,StudyType,StartDate,LocationFacility,LocationCity,LocationCountry,LocationStatus"

export const europeCountries: { country: string; italian: string }[] = [
  { country: "Germany", italian: "Germania" },
  { country: "France", italian: "Francia" },
  { country: "Spain", italian: "Spagna" },
  { country: "Netherlands", italian: "Paesi Bassi" },
  { country: "Belgium", italian: "Belgio" },
]

type RawStudy = {
  protocolSection: {
    identificationModule: { nctId: string }
    statusModule?: { startDateStruct?: { date?: string } }
    designModule?: { studyType?: string; phases?: string[] }
    contactsLocationsModule?: { locations?: { facility?: string; city?: string; country?: string; status?: string }[] }
  }
}

const italianCity: Record<string, string> = {
  Milan: "Milano", Rome: "Roma", Naples: "Napoli", Turin: "Torino", Florence: "Firenze", Genoa: "Genova",
  Padua: "Padova", Venice: "Venezia", Bologna: "Bologna", Syracuse: "Siracusa", Leghorn: "Livorno",
}
export const cityName = (city: string) => italianCity[city] ?? city

export function normalizeStudy(raw: RawStudy): Study {
  const p = raw.protocolSection
  return {
    id: p.identificationModule.nctId,
    phases: (p.designModule?.phases ?? ["NA"]) as Phase[],
    type: p.designModule?.studyType ?? "",
    start: p.statusModule?.startDateStruct?.date,
    centres: (p.contactsLocationsModule?.locations ?? [])
      .filter((l) => l.country === "Italy" && l.city)
      .map((l) => ({
        facility: l.facility ?? "", city: cityName(l.city!), country: "Italia",
        recruiting: l.status === "RECRUITING", status: l.status,
      })),
  }
}

async function call(params: Record<string, string>) {
  const url = `${API}?${new URLSearchParams({ "filter.overallStatus": "RECRUITING", ...params })}`
  const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`ClinicalTrials.gov ${res.status}`)
  return res.json() as Promise<{ studies: RawStudy[]; totalCount?: number }>
}

export async function fetchTrialReport(query: string): Promise<TrialReport> {
  const [italy, comparisons] = await Promise.all([
    call({ "query.cond": query, "query.locn": "Italy", fields: FIELDS, pageSize: "40", countTotal: "true" }),
    Promise.allSettled(europeCountries.map(({ country }) =>
      call({ "query.cond": query, "query.locn": country, pageSize: "1", countTotal: "true", fields: "NCTId" }))),
  ])
  return {
    condition: query,
    fetchedAt: new Date().toISOString(),
    live: true,
    italy: italy.studies.map(normalizeStudy).filter((s) => s.centres.length > 0),
    italyTotal: italy.totalCount ?? italy.studies.length,
    europe: comparisons.flatMap((result, index) => {
      if (result.status !== "fulfilled" || typeof result.value.totalCount !== "number") return []
      return [{ ...europeCountries[index], total: result.value.totalCount }]
    }),
  }
}

/** Fase spiegata in parole semplici: cosa significa per chi legge. */
export const phaseInfo: Record<Phase, { label: string; plain: string; step: number }> = {
  EARLY_PHASE1: { label: "Fase 1 iniziale", plain: "Primissime prove su poche persone, per capire se è sicuro.", step: 1 },
  PHASE1: { label: "Fase 1", plain: "Si verifica la sicurezza su un piccolo gruppo di persone.", step: 1 },
  PHASE2: { label: "Fase 2", plain: "Si inizia a capire se funziona e a quale dose, su qualche centinaio di persone.", step: 2 },
  PHASE3: { label: "Fase 3", plain: "Si confronta con le cure esistenti su molte persone. È l’ultima fase prima della richiesta di approvazione.", step: 3 },
  PHASE4: { label: "Fase 4", plain: "Il medicinale è già approvato: si continua a osservarlo nella pratica.", step: 4 },
  NA: { label: "Studio senza fase", plain: "Non prova un nuovo medicinale: studia per esempio dispositivi, stili di vita o l’andamento della malattia.", step: 0 },
}

export function topPhase(study: Study): Phase {
  return [...study.phases].filter((phase) => Object.hasOwn(phaseInfo, phase))
    .sort((a, b) => phaseInfo[b].step - phaseInfo[a].step)[0] ?? "NA"
}

const locationStatuses: Readonly<Record<string, string>> = {
  RECRUITING: "In reclutamento",
  ACTIVE_NOT_RECRUITING: "Attiva, non in reclutamento",
  NOT_YET_RECRUITING: "Reclutamento non ancora iniziato",
  ENROLLING_BY_INVITATION: "Iscrizione su invito",
  COMPLETED: "Conclusa",
  SUSPENDED: "Sospesa",
  TERMINATED: "Interrotta",
  WITHDRAWN: "Ritirata",
  AVAILABLE: "Disponibile",
  NO_LONGER_AVAILABLE: "Non più disponibile",
  TEMPORARILY_NOT_AVAILABLE: "Temporaneamente non disponibile",
  APPROVED_FOR_MARKETING: "Autorizzata alla commercializzazione",
}

export function locationStatus(status?: string | null, recruiting = false) {
  if (!status || status === "UNKNOWN" || status === "UNKNOWN_STATUS") {
    return recruiting ? "In reclutamento" : "Stato non indicato"
  }
  return Object.hasOwn(locationStatuses, status) ? locationStatuses[status] : status.replaceAll("_", " ")
}
