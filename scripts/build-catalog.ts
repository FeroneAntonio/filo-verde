import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"
import {
  kinds, normalizeCatalog,
  type AslMatch, type AslOffice, type CatalogDetail, type CatalogEditorial,
  type CatalogKind, type CatalogTrial, type IndexedEntry,
} from "../lib/catalog-types.ts"

import { searchScenarios } from "../lib/search-orchestrator.ts"

type SourceRow = {
  id: string
  name: string
  source_id: string
  code?: string | null
  url?: string
  chapter?: string
  status?: string
  synonyms?: string[]
  definitions?: string[]
  atc_codes?: string[]
  atc?: string | null
  international_non_proprietary_name?: string | null
}
type RawCatalog = CatalogEditorial & {
  snapshot_date: string
  regole_di_presentazione: unknown
  indicatori_di_contesto: { status: string }[]
  orphanet_it: SourceRow[]
  issalute_az: SourceRow[]
  istat_icd10_it_2005: SourceRow[]
  icd11_mms: SourceRow[]
  aifa_principi_attivi: SourceRow[]
  aifa_atc: SourceRow[]
  ema_medicinali_umani: SourceRow[]
  clinicaltrials_it: CatalogTrial[]
  min_asl_2026: (AslOffice & { region_code: string; asl_code: string })[]
  min_asl_comuni_2024: {
    id: string; name: string; region: string; region_code: string; asl_code: string; asl_name: string; year: number
  }[]
}

const input = "data/fonte/catalogo-2026-12-01.json.gz"
const catalog: RawCatalog = JSON.parse(gunzipSync(readFileSync(input)).toString("utf8"))
const out = "data/derived"
mkdirSync(`${out}/details`, { recursive: true })

function write(file: string, value: unknown) {
  const destination = `${out}/${file}.json`
  const temporary = `${destination}.${process.pid}.tmp`
  writeFileSync(temporary, JSON.stringify(value))
  renameSync(temporary, destination)
}

function entry(kind: CatalogKind, row: SourceRow): CatalogDetail {
  const title = kind === "icd11" ? row.name.replace(/^(?:-\s+)+/u, "") : row.name
  return {
    id: row.id, kind, title, src: row.source_id, url: row.url,
    code: row.code ?? undefined, codes: row.atc_codes ?? (row.atc ? [row.atc] : undefined),
    syn: row.synonyms,
  }
}

function internationalName(row: { international_non_proprietary_name?: string | null }) {
  const name = row.international_non_proprietary_name?.trim()
  return name && /\p{L}/u.test(name) && !/^(?:not applicable|not available|n\/a|none|see )/iu.test(name) ? name : undefined
}

const details: Record<CatalogKind, CatalogDetail[]> = {
  scheda: catalog.schede.map((sheet) => ({
    id: sheet.id, kind: "scheda", title: sheet.name, syn: sheet.synonyms,
    codes: sheet.icd11_codes, src: sheet.source_ids[0],
  })),
  orphanet: catalog.orphanet_it.filter((row) => row.status?.startsWith("Attivo")).map((row) => ({
    ...entry("orphanet", row), definitions: row.definitions, status: row.status,
  })),
  issalute: catalog.issalute_az.map((row) => entry("issalute", row)),
  istat: catalog.istat_icd10_it_2005.map((row) => entry("istat", row)),
  icd11: catalog.icd11_mms.filter((row) => row.chapter !== "X" && row.chapter !== "V").map((row) => entry("icd11", row)),
  principio: catalog.aifa_principi_attivi.map((row) => entry("principio", row)),
  ema: catalog.ema_medicinali_umani.flatMap((row) => {
    const name = internationalName(row)
    return name ? [entry("ema", { ...row, name })] : []
  }),
}

for (const scenario of searchScenarios) {
  const kind = scenario.searchType === "CONDITION" ? "scheda" : "principio"
  const equivalents = details[kind].filter((row) => normalizeCatalog(row.title) === normalizeCatalog(scenario.title))
  const codes = [...new Set(equivalents.flatMap((row) => row.codes ?? []))]
  details[kind].push({
    id: scenario.id, kind, title: scenario.title, syn: [...scenario.synonyms], src: scenario.source,
    codes: codes.length ? codes : undefined,
  })
}

const atcNames = new Map(catalog.aifa_atc.map((row) => [row.code, normalizeCatalog(row.name)]))
const search: IndexedEntry[] = []
for (const kind of kinds) {
  const byId = Object.fromEntries(details[kind].map((row) => [row.id, row]))
  write(`details/${kind}`, byId)
  const ordered = Object.values(byId).sort((a, b) => a.title.localeCompare(b.title, "it") || a.id.localeCompare(b.id))
  for (const { definitions: _definitions, status: _status, ...row } of ordered) {
    const codes = row.code ? [row.code, ...(row.codes ?? [])] : row.codes ?? []
    if (kind === "orphanet" && row.code) codes.push(`ORPHA:${row.code}`)
    search.push({
      ...row,
      terms: [row.title, ...(row.syn ?? [])].map(normalizeCatalog),
      exactCodes: codes.map(normalizeCatalog),
      primaryCodes: kind === "principio" ? codes.filter((code) => atcNames.get(code) === normalizeCatalog(row.title)).map(normalizeCatalog) : undefined,
    })
  }
}
write("search", search)
write("schede", {
  schede: catalog.schede,
  percorsi_servizi: catalog.percorsi_servizi,
  fonti: catalog.fonti,
  regole_di_presentazione: catalog.regole_di_presentazione,
  indicatori_di_contesto: catalog.indicatori_di_contesto.filter((row) => row.status === "verificato"),
})
write("trials", { date: catalog.snapshot_date, studies: catalog.clinicaltrials_it.map((study) => ({
  id: study.id, url: study.url, conditions_registry: study.conditions_registry, condition_mesh: study.condition_mesh,
  phases: study.phases, study_type: study.study_type, italy_cities: study.italy_cities,
  italian_institutional_centres: study.italian_institutional_centres,
})) })

const offices = Object.fromEntries(catalog.min_asl_2026.map(({ region_code, asl_code, ...office }) => [`${region_code}:${asl_code}`, office]))
const municipalities: AslMatch[] = catalog.min_asl_comuni_2024.map((row) => ({
  id: row.id, name: row.name, region: row.region, aslName: row.asl_name, year: row.year,
  office: offices[`${row.region_code}:${row.asl_code}`],
}))
write("asl", municipalities)
console.log(`Indice Filo Verde · ${search.length.toLocaleString("it-IT")} voci, ${municipalities.length.toLocaleString("it-IT")} relazioni comune–ASL.`)

// Indice regolatorio per le quattro casistiche della voce: stato EMA, presenza nelle liste AIFA,
// registri di monitoraggio, elenchi 648 e strutture pubbliche di ricovero. Solo campi pubblici del catalogo.
type RawRegulatory = {
  ema_medicinali_umani: { id: string; international_non_proprietary_name: string | null; name: string; mesh_topics?: string[]; medicine_status?: string | null; approval_date?: string | null; atc?: string | null }[]
  aifa_principi_attivi: { name: string }[]
  aifa_registri_indicizzati: { id: string; name: string; active_substance: string; monitoring_type: string; list_status: string; area?: string | null }[]
  aifa_648_atti: { id: string; active_substance_index_label: string; gazzetta_ufficiale_reference?: string | null }[]
  min_ricovero_pubbliche_2022: { id: string; name: string; region: string; region_code: string; municipality: string; province: string; hospital_type: string }[]
  legami_clinici_documentali: { condition_id: string; sostanze: string[] }[]
}
const regulatory = catalog as unknown as RawRegulatory
write("regulatory", {
  ema: regulatory.ema_medicinali_umani
    .flatMap((row) => {
      const inn = internationalName(row)
      return inn ? [{ id: row.id, inn, mesh: row.mesh_topics ?? [], status: row.medicine_status ?? null, approved: row.approval_date ?? null, atc: row.atc ?? null }]
        : []
    }),
  aifa: [...new Set(regulatory.aifa_principi_attivi.map((row) => normalizeCatalog(row.name)))],
  registers: regulatory.aifa_registri_indicizzati.map((row) => ({
    id: row.id, indication: row.name, substance: row.active_substance, type: row.monitoring_type, status: row.list_status, area: row.area ?? null,
  })),
  law648: regulatory.aifa_648_atti.map((row) => ({ id: row.id, substance: row.active_substance_index_label, gu: row.gazzetta_ufficiale_reference ?? null })),
  links: regulatory.legami_clinici_documentali.map((row) => ({ condition: row.condition_id, substances: row.sostanze })),
  hospitals: regulatory.min_ricovero_pubbliche_2022.map((row) => ({
    id: row.id, name: row.name, region: row.region, regionCode: row.region_code, municipality: row.municipality, province: row.province, type: row.hospital_type,
  })),
})
