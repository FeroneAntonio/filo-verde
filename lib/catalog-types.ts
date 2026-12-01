export const catalogKinds = {
  scheda: "Schede guidate",
  issalute: "Salute A–Z (ISSalute)",
  orphanet: "Malattie rare (Orphanet)",
  istat: "Nomi italiani (Istat)",
  icd11: "Classificazione OMS",
  principio: "Principi attivi (AIFA)",
  ema: "Nomenclatura EMA",
} as const

export type CatalogKind = keyof typeof catalogKinds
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
