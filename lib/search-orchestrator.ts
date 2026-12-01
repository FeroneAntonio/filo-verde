import type { CaseKey } from "./regulatory.ts"

export type SearchRole = "PUBLIC" | "SPECIALIST"
type SearchKey = "emicrania" | "sla" | "brentuximab-vedotin" | "tominersen"

export type SearchScenario = {
  key: SearchKey
  id: `scenario:${SearchKey}`
  title: string
  searchType: "CONDITION" | "MOLECULE"
  enTerm: string
  status: CaseKey
  synonyms: readonly string[]
  source: string
}

export const searchScenarios: readonly SearchScenario[] = [
  {
    key: "emicrania", id: "scenario:emicrania", title: "Emicrania",
    searchType: "CONDITION", enTerm: "Migraine", status: "SSN_AVAILABLE",
    synonyms: ["Migraine"], source: "aifa-emicrania",
  },
  {
    key: "sla", id: "scenario:sla", title: "Sclerosi Laterale Amiotrofica",
    searchType: "CONDITION", enTerm: "Amyotrophic Lateral Sclerosis", status: "CLINICAL_TRIAL_ONLY",
    synonyms: ["SLA", "ALS", "Amyotrophic Lateral Sclerosis"], source: "ctgov",
  },
  {
    key: "brentuximab-vedotin", id: "scenario:brentuximab-vedotin", title: "brentuximab vedotin",
    searchType: "MOLECULE", enTerm: "brentuximab vedotin", status: "EMA_APPROVED_PENDING_IT",
    synonyms: [], source: "ema-medicines",
  },
  {
    key: "tominersen", id: "scenario:tominersen", title: "tominersen",
    searchType: "MOLECULE", enTerm: "tominersen", status: "CLINICAL_TRIAL_ONLY",
    synonyms: [], source: "ctgov",
  },
]

export function getSearchScenario(id: string) {
  return searchScenarios.find((scenario) => scenario.id === id)
}

export function getScenarioView(scenario: SearchScenario, role: SearchRole, region?: string) {
  const specialist = role === "SPECIALIST"
  const awaitingItaly = scenario.status === "EMA_APPROVED_PENDING_IT"
  const regionalStep = awaitingItaly
    ? ["LAZ", "LAZIO", "12", "120"].includes(region?.trim().toUpperCase() ?? "")
      ? "Valutazione regionale simulata nel Lazio"
      : "Valutazione nazionale simulata"
    : undefined

  return {
    status: scenario.status,
    showTechnicalTrials: specialist && scenario.status === "CLINICAL_TRIAL_ONLY",
    showAccessChecklists: specialist && awaitingItaly,
    showReimbursementDetails: specialist && scenario.status === "SSN_AVAILABLE",
    regionalStep,
  }
}
