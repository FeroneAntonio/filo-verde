import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  kinds, normalizeCatalog,
  type AslMatch, type CatalogDetail, type CatalogEditorial, type CatalogKind, type CatalogTrial,
  type IndexedEntry, type SearchResult,
} from "./catalog-types.ts"

const derived = join(process.cwd(), "data", "derived")
const cache = new Map<string, unknown>()

function read<T>(file: string): T {
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(join(derived, `${file}.json`), "utf8")))
  return cache.get(file) as T
}

export const searchPageSize = 20

export function searchCatalog(query: string, kind?: CatalogKind, offset = 0): SearchResult {
  const term = normalizeCatalog(query).replace(/^orpha\s*:\s*/u, "orpha:")
  const counts = Object.fromEntries(kinds.map((key) => [key, 0])) as SearchResult["counts"]
  if (!term) return { results: [], total: 0, counts }

  const buckets: IndexedEntry[][] = Array.from({ length: 6 }, () => [])
  for (const row of read<IndexedEntry[]>("search")) {
    const code = row.exactCodes.includes(term)
    const exact = row.terms.includes(term)
    const prefix = row.terms[0].startsWith(term)
    if (!code && !exact && !prefix && !row.terms.some((value) => value.includes(term))) continue
    counts[row.kind]++
    if (kind && row.kind !== kind) continue
    // Within each rank the build orders entries by source priority and then by title.
    const rank = row.primaryCodes?.includes(term) ? 0 : code ? 1 : row.kind === "scheda" ? 2 : exact ? 3 : prefix ? 4 : 5
    buckets[rank].push(row)
  }

  const matches = buckets.flat()

  return {
    results: matches.slice(offset, offset + searchPageSize).map(({ terms: _terms, exactCodes: _codes, primaryCodes: _primary, ...row }) => row),
    total: matches.length,
    counts,
  }
}

export function catalogDetail(id: string) {
  const kindByPrefix: Record<string, CatalogKind> = {
    orpha: "orphanet", iss: "issalute", "istat-icd10-2005": "istat",
    icd11: "icd11", "aifa-pa": "principio", ema: "ema",
  }
  const kind = id.includes(":") ? kindByPrefix[id.split(":")[0]] : "scheda"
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
  const exact = municipalities.filter((row) => name(row) === term || name(row).startsWith(`${term} (`))
  return exact.length ? exact : municipalities.filter((row) => name(row).startsWith(term)).slice(0, 20)
}

/** Numero di studi nell'istantanea del registro, con la data: serve ai numeri della home. */
export function trialSnapshotSummary() {
  const { date, studies } = read<{ date: string; studies: CatalogTrial[] }>("trials")
  return { date, total: studies.length }
}
