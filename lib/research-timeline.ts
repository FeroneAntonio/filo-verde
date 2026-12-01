import type { Study, TrialReport } from "./trials.ts"

const millisecondsPerDay = 86_400_000
export const medianAvailabilityDays = 393
export const averageAvailabilityDays = 441
const activeStatuses = ["RECRUITING", "ACTIVE_NOT_RECRUITING", "NOT_YET_RECRUITING", "ENROLLING_BY_INVITATION"]

export function isActiveStudy(study: Study) {
  return activeStatuses.includes(study.overallStatus ?? "")
}

export function timelineStudy(report: TrialReport) {
  const active = report.italy.filter(isActiveStudy)
  const asOf = report.fetchedAt.slice(0, 10)
  const recruitingPhase = active.filter((study) =>
    (study.phases.includes("PHASE2") || study.phases.includes("PHASE3")) &&
    study.centres.some((site) => site.recruiting))
  return recruitingPhase.find((study) => observedTimeline(study, asOf).remainingDays !== undefined)
    ?? recruitingPhase.find((study) => study.start && study.primaryCompletion?.date)
    ?? active.find((study) => study.start && study.primaryCompletion?.date)
    ?? active[0]
}

function asTimestamp(value: string) {
  if (!/^\d{4}(?:-\d{2}){0,2}$/u.test(value)) return
  const full = value.length === 4 ? value + "-01-01" : value.length === 7 ? value + "-01" : value
  const time = Date.parse(full + "T00:00:00Z")
  if (!Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === full) return time
}

export function daysBetween(from: string, to: string) {
  const start = asTimestamp(from)
  const end = asTimestamp(to)
  return start !== undefined && end !== undefined ? Math.round((end - start) / millisecondsPerDay) : undefined
}

export function observedTimeline(study: Study, asOf: string) {
  const end = study.primaryCompletion
  const elapsedDays = study.start && study.startType === "ACTUAL" ? daysBetween(study.start, asOf) : undefined
  const remainingDays = end?.type === "ESTIMATED" ? daysBetween(asOf, end.date) : undefined
  return {
    elapsedDays: elapsedDays !== undefined && elapsedDays >= 0 ? elapsedDays : undefined,
    remainingDays: remainingDays !== undefined && remainingDays >= 0 ? remainingDays : undefined,
  }
}
