import archive from "../data/ingredient-trials.json"
import type { IngredientProgress } from "./molecule-progress"
import type { SearchScenario } from "./search-orchestrator"
import { scenarioReferences } from "./search-references"
import { t1dIngredients, teplizumabProgress } from "./t1d-ingredients"
import type { Study } from "./trials"

const studyIndex = archive.byName as Partial<Record<string, Study[]>>

const migraineRegistry = {
  label: "AIFA · Registri di monitoraggio per l’emicrania",
  href: "https://www.aifa.gov.it/en/-/modifica-registri-aimovig-ajovy-ed-emgality-emicrania-",
}
const veneto = [{
  region: "Veneto", label: "Veneto · Centri prescrittori per l’emicrania",
  href: "https://bur.regione.veneto.it/BurvServices/Pubblica/DettaglioDecreto.aspx?id=580047",
}]
const prescriptions: Partial<Record<string, IngredientProgress["professional"]>> = {
  erenumab: { instrument: migraineRegistry, regional: veneto },
  galcanezumab: { instrument: migraineRegistry, regional: veneto },
  rimegepant: {
    instrument: { label: "AIFA · Registro e schede di monitoraggio", href: "https://www.aifa.gov.it/en/-/attivazione-web-e-pubblicazione-schede-di-monitoraggio-registro-vydura" },
    regional: veneto,
  },
  tofersen: {
    instrument: { label: "AIFA · Registro e schede di monitoraggio", href: "https://www.aifa.gov.it/-/attivazione-web-e-pubblicazione-schede-di-monitoraggio-registro-qalsody" },
  },
}

const slaResearch: readonly IngredientProgress[] = [
  {
    inn: "masitinib", status: "CLINICAL_TRIAL_ONLY", indication: "Sclerosi Laterale Amiotrofica",
    regulatoryNote: "Il dossier per questa indicazione ha ricevuto un parere negativo dell’EMA. Lo studio resta distinto dal percorso autorizzativo.",
    source: {
      label: "EMA · Valutazione del masitinib per la SLA",
      href: "https://www.ema.europa.eu/en/documents/assessment-report/masitinib-ab-science-epar-refusal-public-assessment-report_en.pdf#page=173",
    },
  },
  {
    inn: "pridopidine", status: "CLINICAL_TRIAL_ONLY", indication: "Sclerosi Laterale Amiotrofica",
    source: {
      label: "OMS · Denominazione internazionale del principio attivo",
      href: "https://cdn.who.int/media/docs/default-source/international-nonproprietary-names-%28inn%29/rl64.pdf#page=18",
    },
  },
]

export function scenarioIngredients(scenario: SearchScenario) {
  if (scenario.key === "brentuximab-vedotin") {
    return { items: [{
      inn: scenario.title,
      status: "EMA_APPROVED_PENDING_IT",
      indication: "Nuova indicazione simulata",
      regulatoryNote: "Il medicinale ha un’autorizzazione europea e indicazioni rimborsate in Italia. L’iter mostrato per la nuova indicazione appartiene alla demo.",
      professional: { ema: scenarioReferences.europeanAuthorisation },
      source: scenarioReferences.europeanAuthorisation,
      demo: true,
    }] satisfies IngredientProgress[] }
  }
  if (scenario.key === "diabete-1") return { items: t1dIngredients }
  if (scenario.key === "teplizumab") return { items: [teplizumabProgress] }
  if (scenario.key === "tominersen") {
    return { items: [{
      inn: scenario.title,
      status: "CLINICAL_TRIAL_ONLY",
      indication: "Malattia di Huntington",
      source: scenarioReferences.tominersenDevelopment,
    }] satisfies IngredientProgress[] }
  }

  const references = scenario.key === "sla" ? scenarioReferences.slaMolecules : scenarioReferences.migraineMolecules
  const indications: Readonly<Record<string, string>> = {
    riluzolo: "Sclerosi laterale amiotrofica",
    tofersen: "SLA associata a mutazione SOD1, in persone adulte",
    erenumab: "Prevenzione dell’emicrania, secondo i criteri AIFA",
    galcanezumab: "Prevenzione dell’emicrania, secondo i criteri AIFA",
    rimegepant: "Indicazioni di emicrania documentate da AIFA",
  }
  const items = references.map(({ inn, className, reference, source }): IngredientProgress => ({
    inn,
    status: "SSN_AVAILABLE",
    indication: indications[inn] ?? scenario.title,
    className,
    regulatoryNote: reference,
    source,
    professional: { aifa: source, ...prescriptions[inn] },
    trials: studyIndex[inn] ?? [],
  }))
  if (scenario.key === "sla") {
    items.push(...slaResearch.flatMap((item) => {
      const trials = studyIndex[item.inn]
      return trials?.some((study) => study.overallStatus === "RECRUITING") ? [{ ...item, trials }] : []
    }))
  }
  return { items, trialArchiveDate: archive.fetchedAt }
}
