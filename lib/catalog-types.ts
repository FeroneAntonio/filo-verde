export const catalogKinds = {
  scheda: "Schede guidate",
  issalute: "Salute A–Z (ISSalute)",
  orphanet: "Malattie rare (Orphanet)",
  istat: "Nomi italiani (Istat)",
  icd11: "Classificazione OMS",
  principio: "Principi attivi",
  ema: "Medicinali autorizzati in UE (EMA)",
} as const

export type CatalogKind = keyof typeof catalogKinds

/** Due gruppi per filtrare subito i suggerimenti: malattie da una parte, principi attivi dall'altra. */
export const catalogGroups = {
  patologie: ["scheda", "orphanet", "icd11", "issalute", "istat"],
  principi: ["principio", "ema"],
} as const satisfies Record<string, readonly CatalogKind[]>
export type CatalogGroup = keyof typeof catalogGroups
export const kinds = Object.keys(catalogKinds) as CatalogKind[]

export type CatalogEntry = {
  id: string
  kind: CatalogKind
  title: string
  code?: string
  codes?: string[]
  syn?: string[]
  url?: string
  src: string
}

export type IndexedEntry = CatalogEntry & { terms: string[]; exactCodes: string[]; primaryCodes?: string[] }
export type CatalogDetail = CatalogEntry & { definitions?: string[]; status?: string }
export type SearchResult = { results: CatalogEntry[]; total: number; counts: Record<CatalogKind, number> }

export type CatalogSource = { id: string; ente: string; titolo: string; url: string; consultato_il: string; data_url?: string }
export type CatalogSheet = {
  id: string
  name: string
  synonyms: string[]
  icd11_codes: string[]
  plain: string
  questions: string[]
  trial_query_en: string | null
  priority: number
  source_ids: string[]
  catalog_refs: string[]
  catalog_study_ids: string[]
}
export type ServicePath = { id: string; label: string; steps: string[]; source_ids: string[] }
export type CatalogEditorial = {
  schede: CatalogSheet[]
  percorsi_servizi: ServicePath[]
  fonti: CatalogSource[]
}
export type CatalogTrial = {
  id: string
  conditions_registry: string[]
  condition_mesh: { term: string }[]
  phases: string[]
  study_type: string
  italy_cities: { city: string; reported_statuses: string[] }[]
  italian_institutional_centres: { name: string; city: string; status: string | null }[]
  url: string
}
export type AslOffice = { name: string; address: string | null; postcode: string | null; municipality: string | null; province: string | null; phone: string | null; website: string | null; year: number }
export type AslMatch = { id: string; name: string; region: string; aslName: string; year: number; office?: AslOffice }

export function normalizeCatalog(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[’‘ʼ'`\p{Pd}]/gu, " ").replace(/\s+/gu, " ").trim()
}

/** Ente, dataset e indirizzo di provenienza di ogni voce di ricerca, mostrati accanto al risultato. */
export const sourceInfo: Readonly<Record<string, { label: string; url: string }>> = {
  "min-diabete-1": { label: "Ministero della Salute", url: "https://www.salute.gov.it/new/it/tema/diabete/diabete-mellito-tipo-1/" },
  "min-gestazionale": { label: "Ministero della Salute", url: "https://www.salute.gov.it/new/it/tema/salute-della-donna/diabete-gestazionale/" },
  "iss-diabete": { label: "ISS · EpiCentro", url: "https://www.epicentro.iss.it/diabete/" },
  "iss-az": { label: "ISS · ISSalute A–Z", url: "https://www.issalute.it/index.php/saluteaz-saz/c/118-la-salute-dalla-a-alla-z.html" },
  "who-icd11": { label: "OMS · ICD-11 MMS 2026-01", url: "https://icd.who.int/browse/2026-01/mms/en" },
  orphadata: { label: "Orphanet · Orphadata 2026", url: "https://www.orphacode.org/pack-nomenclature/" },
  "istat-icd10-2005": { label: "Istat · ICD-10 edizione 2005", url: "https://www.istat.it/classificazione/classificazione-statistica-internazionale-delle-malattie-e-dei-problemi-sanitari-correlati/" },
  "aifa-teplizumab": { label: "Gazzetta Ufficiale · Determina AIFA 1542/2026", url: "https://www.gazzettaufficiale.it/eli/id/2026/11/13/26A05903/sg" },
  "aifa-emicrania": { label: "AIFA · Rimborsabilità nell’emicrania", url: "https://www.aifa.gov.it/en/-/modifica-registri-aimovig-ajovy-ed-emgality-emicrania-" },
  ctgov: { label: "ClinicalTrials.gov · Registro pubblico", url: "https://clinicaltrials.gov/" },
  "aifa-pa": { label: "AIFA · Liste dei farmaci", url: "https://www.aifa.gov.it/liste-dei-farmaci" },
  "ema-medicines": { label: "EMA · Dati dei medicinali", url: "https://www.ema.europa.eu/en/medicines/download-medicine-data" },
}

/** «aifa.gov.it» da un indirizzo completo, per mostrare il sito della fonte in poco spazio. */
export function sourceHost(url: string) {
  try { return new URL(url).hostname.replace(/^www\./u, "") } catch { return url }
}

/**
 * Formato uniforme dei nomi: le fonti scrivono tutto maiuscolo (AIFA) o tutto minuscolo (EMA).
 * Se il nome è interamente in uno dei due formati diventa «Brentuximab vedotin»; gli altri restano come nella fonte.
 */
export function displayTitle(title: string) {
  if (!/\p{L}/u.test(title)) return title
  const upper = title === title.toLocaleUpperCase("it")
  const lower = title === title.toLocaleLowerCase("it")
  if (!upper && !lower) return title
  const text = title.toLocaleLowerCase("it")
  return text.charAt(0).toLocaleUpperCase("it") + text.slice(1)
}
