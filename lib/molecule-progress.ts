import { cityCoordinates, distanceKm } from "./geo.ts"
import { phaseInfo, type Centre, type Study } from "./trials.ts"

export type IngredientStatus =
  | "SSN_AVAILABLE"
  | "EMA_APPROVED_PENDING_IT"
  | "EMA_AUTHORISED_IT_UNVERIFIED"
  | "CLINICAL_TRIAL_ONLY"
  | "REFERENCE_CENTERS_ONLY"
  | "AIFA_LISTED"
  | "REGULATORY_UNVERIFIED"

export type IngredientProgress = {
  inn: string
  status: IngredientStatus
  indication?: string
  regulatoryNote?: string
  className?: string
  source?: { label: string; href: string }
  trials?: readonly Study[]
  demo?: boolean
  emaDate?: string
  aifaDate?: string
  stageEvidence?: Partial<Record<IngredientStageId, { text: string; href: string; source: string }>>
  timelineNote?: string
  professional?: {
    aifa?: { label: string; href: string }
    ema?: { label: string; href: string }
    instrument?: { label: string; href: string }
    regional?: readonly { region: string; label: string; href: string }[]
    supply?: string
  }
}

const stageIds = ["phase1", "phase2", "phase3", "ema", "aifa", "phase4"] as const
export type IngredientStageId = (typeof stageIds)[number]
export type IngredientStageState = "complete" | "current" | "future" | "unknown" | "documented"
export type IngredientStage = { id: IngredientStageId; state: IngredientStageState }
export type ClinicalPhase = 1 | 2 | 3

export type IngredientTimeline = IngredientProgress & {
  stages: IngredientStage[]
  phase?: ClinicalPhase
  documentedPhase?: ClinicalPhase
  anchorStudy?: Study
  phase4Studies: Study[]
  evidenceNote?: string
}

export type IngredientProgressSubgroup = {
  phase?: ClinicalPhase
  molecules: IngredientTimeline[]
}
export type IngredientProgressGroup = {
  status: IngredientStatus
  subgroups: IngredientProgressSubgroup[]
}

export type IngredientTrialSite = { centre: Centre; km?: number }
export type IngredientTrialSites = { study: Study; sites: IngredientTrialSite[]; km?: number }

export const primaryCompletionNote = "Il completamento primario riguarda la raccolta dei dati per l’obiettivo principale dello studio. La data non indica quando arriveranno una decisione regolatoria o il rimborso."

const statusOrder: readonly IngredientStatus[] = [
  "SSN_AVAILABLE",
  "EMA_APPROVED_PENDING_IT",
  "EMA_AUTHORISED_IT_UNVERIFIED",
  "CLINICAL_TRIAL_ONLY",
  "REFERENCE_CENTERS_ONLY",
  "AIFA_LISTED",
  "REGULATORY_UNVERIFIED",
]
const phaseOrder: readonly (ClinicalPhase | undefined)[] = [3, 2, 1, undefined]
const reportedHistory = new Set(["COMPLETED", "ACTIVE_NOT_RECRUITING", "TERMINATED", "SUSPENDED"])

const evidenceNotes: Partial<Record<IngredientStatus, string>> = {
  AIFA_LISTED: "L’anagrafica AIFA documenta il principio attivo. Per verificare rimborso e condizioni serve la determina della confezione e dell’indicazione.",
  EMA_AUTHORISED_IT_UNVERIFIED: "È documentata l’autorizzazione europea. Stato del rimborso e tempi dell’iter in Italia da verificare.",
  REGULATORY_UNVERIFIED: "Le fonti del catalogo non documentano un iter clinico o regolatorio per questa voce.",
  REFERENCE_CENTERS_ONLY: "Sono documentati i centri di riferimento. Lo stato regolatorio richiede una fonte dedicata.",
}

const unknownStages: readonly IngredientStageState[] = ["unknown", "unknown", "unknown", "unknown", "unknown", "unknown"]
const regulatoryStages: Record<Exclude<IngredientStatus, "CLINICAL_TRIAL_ONLY">, readonly IngredientStageState[]> = {
  SSN_AVAILABLE: ["complete", "complete", "complete", "complete", "complete", "current"],
  EMA_APPROVED_PENDING_IT: ["unknown", "unknown", "unknown", "complete", "current", "future"],
  EMA_AUTHORISED_IT_UNVERIFIED: ["unknown", "unknown", "unknown", "complete", "unknown", "unknown"],
  REFERENCE_CENTERS_ONLY: unknownStages,
  AIFA_LISTED: unknownStages,
  REGULATORY_UNVERIFIED: unknownStages,
}

function studyRank(study: Study, includePhase4: boolean) {
  return Math.max(0, ...study.phases.filter((phase) => Object.hasOwn(phaseInfo, phase)
    && (includePhase4 || phase !== "PHASE4")).map((phase) => phaseInfo[phase].step))
}

function compareDates(a?: string, b?: string) {
  if (a === b) return 0
  if (!a) return 1
  if (!b) return -1
  return a < b ? -1 : 1
}

function compareStudies(a: Study, b: Study, includePhase4: boolean) {
  return studyRank(b, includePhase4) - studyRank(a, includePhase4)
    || compareDates(a.primaryCompletion?.date, b.primaryCompletion?.date)
    || compareDates(a.start, b.start)
    || a.id.localeCompare(b.id)
}

function researchPhase(study?: Study): ClinicalPhase | undefined {
  const phase = study && studyRank(study, false)
  return phase === 1 || phase === 2 || phase === 3 ? phase : undefined
}

function makeStages(
  status: IngredientStatus, phase: ClinicalPhase | undefined, documentedPhase: ClinicalPhase | undefined,
  completed: ReadonlySet<ClinicalPhase>,
): IngredientStage[] {
  if (status === "CLINICAL_TRIAL_ONLY" && !phase && documentedPhase) {
    return stageIds.map((id, index) => ({
      id, state: completed.has((index + 1) as ClinicalPhase) ? "complete" : index + 1 === documentedPhase ? "documented" : "unknown",
    }))
  }
  if (status !== "CLINICAL_TRIAL_ONLY" || !phase) {
    const states = status === "CLINICAL_TRIAL_ONLY" ? unknownStages : regulatoryStages[status]
    return stageIds.map((id, index) => ({
      id, state: completed.has((index + 1) as ClinicalPhase) ? "complete" : states[index],
    }))
  }
  return stageIds.map((id, index) => ({
    id,
    state: index + 1 === phase ? "current" : completed.has((index + 1) as ClinicalPhase) ? "complete" : index + 1 < phase ? "unknown" : "future",
  }))
}

function buildTimeline(item: IngredientProgress): IngredientTimeline {
  const trials = item.trials ?? []
  const researchOnly = item.status === "CLINICAL_TRIAL_ONLY"
  const anchorStudy = trials
    .filter((study) => study.overallStatus === "RECRUITING"
      && (!researchOnly || !study.phases.includes("PHASE4") || studyRank(study, false) > 0))
    .sort((a, b) => compareStudies(a, b, !researchOnly))[0]
  const historicalStudy = trials
    .filter((study) => study.overallStatus !== "RECRUITING"
      && (study.startType === "ACTUAL" || reportedHistory.has(study.overallStatus ?? "")))
    .sort((a, b) => compareStudies(a, b, false))[0]
  const phase = researchOnly ? researchPhase(anchorStudy) : undefined
  const documentedPhase = researchPhase(historicalStudy)

  const phases = [1, 2, 3] as const
  const completed = new Set<ClinicalPhase>(phases.filter((phase) => item.stageEvidence?.[`phase${phase}`]))
  if (researchOnly) {
    for (const study of trials.filter((entry) => entry.overallStatus === "COMPLETED")) {
      for (const trialPhase of study.phases) {
        const value = phaseInfo[trialPhase]?.step
        if (value === 1 || value === 2 || value === 3) completed.add(value)
      }
    }
  }

  return {
    ...item,
    phase,
    documentedPhase,
    anchorStudy,
    stages: makeStages(item.status, phase, documentedPhase, completed),
    phase4Studies: trials.filter((study) => study.phases.includes("PHASE4"))
      .sort((a, b) => compareStudies(a, b, true)),
    evidenceNote: evidenceNotes[item.status],
  }
}

export function buildIngredientProgress(items: readonly IngredientProgress[]): IngredientProgressGroup[] {
  const timelines = items.map(buildTimeline).sort((a, b) => a.inn.localeCompare(b.inn, "it"))
  return statusOrder.flatMap((status) => {
    const molecules = timelines.filter((timeline) => timeline.status === status)
    if (!molecules.length) return []

    const subgroups = status === "CLINICAL_TRIAL_ONLY" ? phaseOrder.flatMap((phase) => {
      const byPhase = molecules.filter((molecule) => molecule.phase === phase)
      return byPhase.length ? [{ phase, molecules: byPhase }] : []
    }) : [{ molecules }]
    return [{ status, subgroups }]
  })
}

function compareDistances(a?: number, b?: number) {
  if (a === b) return 0
  if (a === undefined) return 1
  if (b === undefined) return -1
  return a - b
}

/** Le distanze sono tra comuni e calcolate in memoria; lo stato della singola sede resta quello del registro. */
export function sortIngredientTrialSites(studies: readonly Study[], origin?: [number, number]): IngredientTrialSites[] {
  return studies.filter((study) => study.overallStatus === "RECRUITING").map((study) => {
    const sites = [...study.centres, ...(study.europeanCentres ?? [])].map((centre) => {
      const point = centre.country === "Italia" || centre.country === "Italy" ? cityCoordinates(centre.city) : undefined
      return { centre, km: origin && point ? distanceKm(origin, point) : undefined }
    }).sort((a, b) => compareDistances(a.km, b.km)
      || a.centre.city.localeCompare(b.centre.city, "it") || a.centre.facility.localeCompare(b.centre.facility, "it"))
    return { study, sites, km: sites[0]?.km }
  }).sort((a, b) => compareDistances(a.km, b.km) || a.study.id.localeCompare(b.study.id))
}
