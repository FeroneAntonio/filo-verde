import { normalizeStudy, type Study } from "./trials.ts"

const migraine = {
  query: "Migraine",
  aliases: [
    "Migraine", "Migraine Disorders", "Migraine Headache", "Chronic Migraine", "Episodic Migraine",
    "Migraine With Aura", "Migraine Without Aura", "Menstrual Migraine", "Pediatric Migraine",
    "Acute Treatment of Migraine",
  ],
}
const sla = {
  query: "Amyotrophic Lateral Sclerosis",
  aliases: [
    "Amyotrophic Lateral Sclerosis", "ALS", "SOD1 Amyotrophic Lateral Sclerosis", "SOD1-ALS",
    "Amyotrophic Lateral Sclerosis Associated With SOD1 Mutation",
  ],
}

// Le denominazioni del registro servono solo per riconoscere corrispondenze esatte.
const searches = {
  erenumab: {
    condition: migraine, inn: "erenumab", aliases: ["AMG334", "erenumab 70 mg", "erenumab 140 mg"],
  },
  galcanezumab: { condition: migraine, inn: "galcanezumab", aliases: ["LY2951742"] },
  rimegepant: {
    condition: migraine, inn: "rimegepant",
    aliases: [
      "BHV3000", "PF-07899801", "rimegepant/BHV3000", "rimegepant (PF-07899801)", "rimegepant 75 mg",
      "rimegepant 75mg daily dosing", "rimegepant 75mg every other day dosing",
    ],
  },
  riluzolo: { condition: sla, inn: "riluzole", aliases: ["riluzolo"] },
  tofersen: { condition: sla, inn: "tofersen", aliases: ["BIIB067", "ISIS 666853"] },
  masitinib: { condition: sla, inn: "masitinib", aliases: ["AB1010", "masitinib (6.0)", "masitinib (4.5)"] },
  pridopidine: { condition: sla, inn: "pridopidine", aliases: ["ACR16"] },
}

export type IngredientName = keyof typeof searches
export const ingredientNames = Object.keys(searches) as IngredientName[]
export type IngredientTrialSnapshot = { fetchedAt: string; byName: Record<string, Study[]> }

type RawIngredientStudy = Parameters<typeof normalizeStudy>[0] & {
  protocolSection: {
    conditionsModule?: { conditions?: string[] }
    armsInterventionsModule?: {
      interventions?: { type?: string; name?: string; otherNames?: string[] }[]
    }
  }
}

function normalized(label: string) {
  return label.trim().toLowerCase().replace(/\s+/gu, " ")
}

export function matchIngredientStudy(name: IngredientName, raw: RawIngredientStudy): Study | undefined {
  const { condition, inn, aliases } = searches[name]
  const protocol = raw.protocolSection
  const allowedConditions = new Set(condition.aliases.map(normalized))
  const allowedNames = new Set([inn, ...aliases].map(normalized))
  const matchesCondition = protocol.conditionsModule?.conditions?.some((item) => allowedConditions.has(normalized(item)))
  const matchesIntervention = protocol.armsInterventionsModule?.interventions?.some(({ type, name, otherNames }) =>
    (type === "DRUG" || type === "BIOLOGICAL") &&
    [name, ...(otherNames ?? [])].some((item) => item && allowedNames.has(normalized(item))))
  const { studyType, phases } = protocol.designModule ?? {}
  if (!matchesCondition || !matchesIntervention || studyType !== "INTERVENTIONAL"
    || (protocol.statusModule?.overallStatus !== "RECRUITING" && !phases?.includes("PHASE4"))) return

  const study = normalizeStudy(raw)
  if (!/^NCT\d{8}$/u.test(study.id) || (!study.centres.length && !study.europeanCentres?.length)) return
  const completion = study.primaryCompletion
  return { ...study, primaryCompletion: completion && { date: completion.date, type: completion.type } }
}

const registry = "https://clinicaltrials.gov/api/v2/studies"
const fields = [
  "NCTId", "Condition", "InterventionType", "InterventionName", "InterventionOtherName", "Phase", "StudyType",
  "StartDate", "StartDateType", "PrimaryCompletionDate", "PrimaryCompletionDateType", "OverallStatus",
  "LocationFacility", "LocationCity", "LocationCountry", "LocationStatus",
].join(",")

export async function fetchIngredientStudies(name: IngredientName): Promise<Study[]> {
  const { condition, inn } = searches[name]
  const parameters = new URLSearchParams({
    "query.cond": condition.query,
    "query.intr": inn,
    "filter.advanced": "AREA[StudyType]INTERVENTIONAL AND (AREA[OverallStatus]RECRUITING OR AREA[Phase]PHASE4)",
    fields,
    pageSize: "100",
  })
  const results = new Map<string, Study>()
  for (;;) {
    const response = await fetch(`${registry}?${parameters}`, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) throw new Error(`ClinicalTrials.gov ${name}: HTTP ${response.status}`)
    const page = await response.json() as { studies: RawIngredientStudy[]; nextPageToken?: string }
    for (const raw of page.studies) {
      const match = matchIngredientStudy(name, raw)
      if (match) results.set(match.id, match)
    }
    if (!page.nextPageToken) return [...results.values()].sort((a, b) => a.id.localeCompare(b.id))
    parameters.set("pageToken", page.nextPageToken)
  }
}
