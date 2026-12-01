import { readFileSync } from "node:fs"
import { join } from "node:path"
import { normalizeCatalog, type CatalogDetail, type CatalogTrial } from "./catalog-types.ts"

/**
 * Le quattro casistiche della voce, ricavate solo dai dati pubblici del catalogo:
 * 1 disponibile in Italia · 2 autorizzato in UE ma non nelle liste AIFA · 3 solo ricerca clinica · 4 solo centri di riferimento.
 * Elenco informativo dello stato regolatorio: nessun ordine di preferenza, nessun confronto tra trattamenti.
 */
export type CaseKey = "SSN_AVAILABLE" | "EMA_APPROVED_PENDING_IT" | "CLINICAL_TRIAL_ONLY" | "REFERENCE_CENTERS_ONLY"
export type Register = { indication: string; type: string; status: string }
export type Molecule = {
  inn: string
  atc: string | null
  emaStatus: string | null
  emaApproved: string | null
  inItaly: boolean
  registers: Register[]
  law648: string | null
}
export type Hospital = { id: string; name: string; regionCode: string; municipality: string; province: string; type: string }
export type Resolution = {
  type: "MOLECULE" | "CONDITION"
  primary: CaseKey
  available: Molecule[]
  pending: Molecule[]
  other: Molecule[]
  trials: { total: number; phases: Record<string, number>; cities: { city: string; count: number }[] }
}

type Raw = {
  ema: { id: string; inn: string; mesh: string[]; status: string | null; approved: string | null; atc: string | null }[]
  aifa: string[]
  registers: { substance: string; indication: string; type: string; status: string }[]
  law648: { substance: string; gu: string | null }[]
  hospitals: Hospital[]
  links: { condition: string; substances: string[] }[]
}

let cache: Raw | undefined
const data = () => (cache ??= JSON.parse(readFileSync(join(process.cwd(), "data", "derived", "regulatory.json"), "utf8")) as Raw)

/**
 * Chiave per confrontare un INN inglese (EMA) con il nome italiano (AIFA): parole senza vocale finale e ordinate.
 * «insulin aspart» e «INSULINA ASPART», «ascorbic acid» e «acido ascorbico» danno la stessa chiave.
 */
const salts = new Set(["sodium", "sodic", "disodium", "disodic", "potassium", "potassic", "calcium", "calcic", "ydroclorid", "cloridrat", "dicloridrat", "diydroclorid", "mesilat", "mesilat", "maleat", "monoydrat", "monoidrat", "ydrat", "idrat"])
export function moleculeKey(name: string) {
  return normalizeCatalog(name.replace(/\(.*?\)/gu, " ").replace(/[;/,+]/gu, " ")).split(" ").filter(Boolean)
    .map((word) => word.replace(/th/gu, "t").replace(/ph/gu, "f").replace(/h/gu, "").replace(/y/gu, "i").replace(/[aeio]$/u, ""))
    .filter((word) => !salts.has(word)).sort().join(" ")
}

let aifaKeys: Set<string> | undefined
const inItaly = (name: string) => (aifaKeys ??= new Set(data().aifa.map(moleculeKey))).has(moleculeKey(name))

function molecule(inn: string, ema?: Raw["ema"][number]): Molecule {
  const key = moleculeKey(inn)
  const raw = data()
  return {
    inn,
    atc: ema?.atc ?? null,
    emaStatus: ema?.status ?? null,
    emaApproved: ema?.approved ?? null,
    inItaly: inItaly(inn),
    registers: raw.registers.filter((row) => moleculeKey(row.substance) === key)
      .map(({ indication, type, status }) => ({ indication, type, status })),
    law648: raw.law648.find((row) => moleculeKey(row.substance) === key)?.gu ?? null,
  }
}

const tokens = (text: string) => new Set(normalizeCatalog(text.replace(/[,;()]/gu, " ")).split(" ").filter((word) => word.length > 1 || /\d/u.test(word)))

/** Un tema MeSH di EMA corrisponde alla patologia se contiene tutte le parole di uno dei suoi nomi inglesi. */
function meshMatches(mesh: string, terms: Set<string>[]) {
  const words = tokens(mesh)
  // Verso preciso: tutte le parole del nome della patologia devono comparire nel tema MeSH.
  return terms.some((term) => term.size > 0 && [...term].every((word) => words.has(word)))
}

const byInn = (a: Molecule, b: Molecule) => a.inn.localeCompare(b.inn, "it")

function summarizeTrials(studies: CatalogTrial[]): Resolution["trials"] {
  const phases: Record<string, number> = {}
  const cities = new Map<string, number>()
  for (const study of studies) {
    const phase = study.phases.find((item) => item !== "NA") ?? "NA"
    phases[phase] = (phases[phase] ?? 0) + 1
    for (const { city } of study.italy_cities) cities.set(city, (cities.get(city) ?? 0) + 1)
  }
  return { total: studies.length, phases, cities: [...cities].map(([city, count]) => ({ city, count })) }
}

export function resolveEntry(entry: CatalogDetail, studies: CatalogTrial[], englishTerms: string[]): Resolution {
  const raw = data()
  const trials = summarizeTrials(studies)
  const isMolecule = entry.kind === "principio" || entry.kind === "ema"

  if (isMolecule) {
    const key = moleculeKey(entry.title)
    const ema = raw.ema.find((row) => moleculeKey(row.inn) === key)
    const item = molecule(entry.title, ema)
    const authorised = ema?.status === "Authorised"
    const primary: CaseKey = item.inItaly ? "SSN_AVAILABLE" : authorised ? "EMA_APPROVED_PENDING_IT" : trials.total ? "CLINICAL_TRIAL_ONLY" : "REFERENCE_CENTERS_ONLY"
    return {
      type: "MOLECULE", primary, trials,
      available: item.inItaly ? [item] : [],
      pending: !item.inItaly && authorised ? [item] : [],
      other: !item.inItaly && !authorised ? [item] : [],
    }
  }

  const terms = englishTerms.map(tokens).filter((term) => term.size > 0)
  const linked = new Map<string, Molecule>()
  // Per le schede guidate valgono i legami documentali curati nel catalogo (es. «insulina» per il tipo 1).
  const curated = entry.kind === "scheda" ? raw.links.find((row) => row.condition === entry.id) : undefined
  for (const substance of curated?.substances ?? []) {
    const words = moleculeKey(substance).split(" ")
    // Solo principi singoli: le associazioni AIFA ed EMA le scrivono in modo diverso e confonderebbero lo stato.
    const rows = raw.ema.filter((row) => row.status === "Authorised" && !/[;/+]/u.test(row.inn)
      && words.every((word) => moleculeKey(row.inn).split(" ").includes(word)))
    if (!rows.length) linked.set(moleculeKey(substance), molecule(substance))
    for (const row of rows) if (!linked.has(moleculeKey(row.inn))) linked.set(moleculeKey(row.inn), molecule(row.inn, row))
  }
  for (const row of curated ? [] : raw.ema) {
    if (row.status !== "Authorised" || /[;/+]/u.test(row.inn) || !row.mesh.some((mesh) => meshMatches(mesh, terms))) continue
    const key = moleculeKey(row.inn)
    if (!linked.has(key)) linked.set(key, molecule(row.inn, row))
  }
  const all = [...linked.values()]
  const available = all.filter((item) => item.inItaly).sort(byInn)
  const pending = all.filter((item) => !item.inItaly).sort(byInn)
  const primary: CaseKey = available.length ? "SSN_AVAILABLE" : pending.length ? "EMA_APPROVED_PENDING_IT"
    : trials.total ? "CLINICAL_TRIAL_ONLY" : "REFERENCE_CENTERS_ONLY"
  return { type: "CONDITION", primary, available, pending, other: [], trials }
}

export const hospitals = () => data().hospitals
