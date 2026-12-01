import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  catalogGroups, kinds, normalizeCatalog,
  type AslMatch, type CatalogDetail, type CatalogGroup, type CatalogEditorial, type CatalogKind, type CatalogTrial,
  type IndexedEntry, type SearchResult,
} from "./catalog-types.ts"

import { getSearchScenario } from "./search-orchestrator.ts"

const derived = join(process.cwd(), "data", "derived")
const cache = new Map<string, unknown>()

function read<T>(file: string): T {
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(join(derived, `${file}.json`), "utf8")))
  return cache.get(file) as T
}

export const searchPageSize = 20

export function searchCatalog(query: string, kind?: CatalogKind, offset = 0, group?: CatalogGroup): SearchResult {
  const term = normalizeCatalog(query).replace(/^orpha\s*:\s*/u, "orpha:")
  const counts = Object.fromEntries(kinds.map((key) => [key, 0])) as SearchResult["counts"]
  if (!term) return { results: [], total: 0, counts }

  // Prima si raccolgono le voci che corrispondono, poi si tolgono i doppioni: se un principio attivo è
  // nell'elenco italiano AIFA, la stessa voce dei dati europei EMA non compare (resta consultabile dentro la voce).
  const hits: { row: IndexedEntry; rank: number }[] = []
  for (const row of read<IndexedEntry[]>("search")) {
    const code = row.exactCodes.includes(term)
    const exact = row.terms.includes(term)
    const prefix = row.terms[0].startsWith(term)
    if (!code && !exact && !prefix && !row.terms.some((value) => value.includes(term))) continue
    // Within each rank the build orders entries by source priority and then by title.
    const scenarioMatch = row.id.startsWith("scenario:") && (exact || prefix)
    const rank = scenarioMatch ? 0 : row.primaryCodes?.includes(term) ? 1 : code ? 2 : row.kind === "scheda" ? 3 : exact ? 4 : prefix ? 5 : 6
    hits.push({ row, rank })
  }
  const italian = new Set(hits.filter(({ row }) => row.kind === "principio").map(({ row }) => normalizeCatalog(row.title)))
  const scenarioTitles = new Set(hits.filter(({ row }) => row.id.startsWith("scenario:"))
    .map(({ row }) => `${row.kind}:${normalizeCatalog(row.title)}`))
  const buckets: IndexedEntry[][] = Array.from({ length: 7 }, () => [])
  for (const { row, rank } of hits) {
    if (row.kind === "ema" && italian.has(normalizeCatalog(row.title))) continue
    if (!row.id.startsWith("scenario:") && scenarioTitles.has(`${row.kind}:${normalizeCatalog(row.title)}`)) continue
    counts[row.kind]++
    if (kind && row.kind !== kind) continue
    if (group && !(catalogGroups[group] as readonly CatalogKind[]).includes(row.kind)) continue
    buckets[rank].push(row)
  }

  const matches = buckets.flat()

  return {
    results: matches.slice(offset, offset + searchPageSize).map(({ terms: _terms, exactCodes: _codes, primaryCodes: _primary, ...row }) => row),
    total: matches.length,
    counts,
  }
}

/** Voce europea EMA con lo stesso nome di un principio attivo AIFA, da citare dentro la voce italiana. */
export function europeanTwin(title: string) {
  const name = normalizeCatalog(title)
  return read<IndexedEntry[]>("search").find((row) => row.kind === "ema" && normalizeCatalog(row.title) === name)
}

export function catalogDetail(id: string) {
  const kindByPrefix: Record<string, CatalogKind> = {
    orpha: "orphanet", iss: "issalute", "istat-icd10-2005": "istat",
    icd11: "icd11", "aifa-pa": "principio", ema: "ema",
  }
  const scenario = getSearchScenario(id)
  const kind = scenario ? (scenario.searchType === "CONDITION" ? "scheda" : "principio")
    : id.includes(":") ? kindByPrefix[id.split(":")[0]] : "scheda"
  if (!kind || !kinds.includes(kind)) return
  const entries = read<Record<string, CatalogDetail>>(`details/${kind}`)
  return Object.hasOwn(entries, id) ? entries[id] : undefined
}

export function catalogEditorial() {
  return read<CatalogEditorial>("schede")
}

export function studiesForEntry(entry: CatalogDetail) {
  const { date, studies } = read<{ date: string; studies: CatalogTrial[] }>("trials")
  const sheet = entry.kind === "scheda" ? catalogEditorial().schede.find((item) => item.id === entry.id) : undefined
  if (sheet) {
    const ids = new Set(sheet.catalog_study_ids)
    return { date, studies: studies.filter((study) => ids.has(study.id)) }
  }
  if (entry.kind === "principio" || entry.kind === "ema") return { date, studies: [] }
  const terms = new Set([entry.title, ...(entry.syn ?? [])].map(normalizeCatalog))
  return { date, studies: studies.filter((study) => [
    ...study.conditions_registry, ...study.condition_mesh.map((item) => item.term),
  ].some((term) => terms.has(normalizeCatalog(term)))) }
}

export function findAsl(query: string) {
  const term = normalizeCatalog(query)
  if (term.length < 2) return []
  const municipalities = read<AslMatch[]>("asl")
  const name = (row: AslMatch) => normalizeCatalog(row.name)
  const base = (row: AslMatch) => row.name.split(" (")[0].length
  const exact = municipalities.filter((row) => name(row) === term || name(row).startsWith(`${term} (`))
  // A parità di prefisso vengono prima i nomi più corti (senza la parte tra parentesi): «rom» propone Roma e i suoi municipi.
  return exact.length ? exact : municipalities.filter((row) => name(row).startsWith(term))
    .sort((a, b) => base(a) - base(b) || a.name.localeCompare(b.name, "it")).slice(0, 20)
}

/** Numero di studi nell'istantanea del registro, con la data: serve ai numeri della home. */
export function trialSnapshotSummary() {
  const { date, studies } = read<{ date: string; studies: CatalogTrial[] }>("trials")
  return { date, total: studies.length }
}
