import type { CaseKey } from "./regulatory.ts"

export type SearchRole = "PUBLIC" | "SPECIALIST"
type SearchKey = "emicrania" | "sla" | "brentuximab-vedotin" | "tominersen" | "teplizumab" | "diabete-1"

export type SearchScenario = {
  key: SearchKey
  id: `scenario:${Exclude<SearchKey, "diabete-1">}` | "diabete-1"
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
    key: "teplizumab", id: "scenario:teplizumab", title: "teplizumab",
    searchType: "MOLECULE", enTerm: "teplizumab", status: "EMA_APPROVED_PENDING_IT",
    synonyms: [], source: "aifa-teplizumab",
  },
  {
    key: "tominersen", id: "scenario:tominersen", title: "tominersen",
    searchType: "MOLECULE", enTerm: "tominersen", status: "CLINICAL_TRIAL_ONLY",
    synonyms: [], source: "ctgov",
  },
]

const type1Diabetes: SearchScenario = {
  key: "diabete-1", id: "diabete-1", title: "Diabete di tipo 1",
  searchType: "CONDITION", enTerm: "Type 1 Diabetes Mellitus", status: "SSN_AVAILABLE",
  synonyms: ["T1D", "5A10", "Diabete mellito di tipo 1"], source: "min-diabete-1",
}

export function getSearchScenario(id: string) {
  if (id === type1Diabetes.id) return type1Diabetes
  return searchScenarios.find((scenario) => scenario.id === id)
}

export function getScenarioView(scenario: SearchScenario, role: SearchRole, region?: string) {
  const specialist = role === "SPECIALIST"
  const awaitingItaly = scenario.status === "EMA_APPROVED_PENDING_IT"
  const regionalStep = scenario.key === "brentuximab-vedotin"
    ? ["LAZ", "LAZIO", "12", "120"].includes(region?.trim().toUpperCase() ?? "")
      ? "Valutazione regionale simulata nel Lazio"
      : "Valutazione nazionale simulata"
    : undefined

  return {
    status: scenario.status,
    showTechnicalTrials: specialist && (scenario.status === "CLINICAL_TRIAL_ONLY" || scenario.key === "teplizumab" || scenario.key === "diabete-1"),
    showAccessChecklists: specialist && (awaitingItaly || scenario.key === "diabete-1"),
    showReimbursementDetails: specialist && scenario.status === "SSN_AVAILABLE",
    regionalStep,
  }
}
