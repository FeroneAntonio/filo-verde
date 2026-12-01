import assert from "node:assert/strict"
import { test } from "node:test"
import { catalogDetail, searchCatalog } from "../lib/catalog.ts"
import { t1dIngredients, teplizumabProgress } from "../lib/t1d-ingredients.ts"
import { getSearchScenario, getScenarioView } from "../lib/search-orchestrator.ts"

const examples = [
  ["Emicrania", "emicrania", "CONDITION", "Migraine", "SSN_AVAILABLE", "patologie"],
  ["Sclerosi Laterale Amiotrofica", "sla", "CONDITION", "Amyotrophic Lateral Sclerosis", "CLINICAL_TRIAL_ONLY", "patologie"],
  ["brentuximab vedotin", "brentuximab-vedotin", "MOLECULE", "brentuximab vedotin", "EMA_APPROVED_PENDING_IT", "principi"],
  ["tominersen", "tominersen", "MOLECULE", "tominersen", "CLINICAL_TRIAL_ONLY", "principi"],
] as const

for (const [title, key, searchType, enTerm, status, group] of examples) {
  test(`l'autocomplete risolve ${title} nella scheda e nelle due viste`, () => {
    const id = `scenario:${key}`
    const selected = searchCatalog(title).results[0]
    assert.equal(selected?.id, id)
    assert.equal(searchCatalog(title, undefined, 0, group).results[0]?.id, id)
    assert.ok(!searchCatalog(title, undefined, 0, group === "principi" ? "patologie" : "principi")
      .results.some((entry) => entry.id === id))
    assert.equal(catalogDetail(id)?.title, title)
    const scenario = getSearchScenario(selected.id)
    assert.ok(scenario)
    assert.equal(scenario.enTerm, enTerm)
    assert.equal(scenario.searchType, searchType)
    assert.equal(scenario.status, status)

    const publicView = getScenarioView(scenario, "PUBLIC")
    const specialistView = getScenarioView(scenario, "SPECIALIST")
    assert.equal(publicView.status, status)
    assert.equal(specialistView.status, status)
    assert.equal(publicView.showTechnicalTrials, false)
    assert.equal(publicView.showAccessChecklists, false)
    assert.equal(publicView.showReimbursementDetails, false)
    assert.equal(specialistView.showTechnicalTrials, status === "CLINICAL_TRIAL_ONLY")
    assert.equal(specialistView.showAccessChecklists, status === "EMA_APPROVED_PENDING_IT")
    assert.equal(specialistView.showReimbursementDetails, status === "SSN_AVAILABLE")
  })
}

test("alias, input libero e cambio di regione conservano la risoluzione prevista", () => {
  for (const alias of ["sla", "ALS", "amyotrophic lateral sclerosis"]) {
    assert.equal(searchCatalog(alias).results[0]?.id, "scenario:sla")
  }
  assert.equal(getSearchScenario("tominersen"), undefined)
  assert.equal(getSearchScenario("scenario:campo-libero"), undefined)
  const scenario = getSearchScenario("scenario:brentuximab-vedotin")
  assert.ok(scenario)

  const lazio = getScenarioView(scenario, "PUBLIC", "Lazio")
  const campania = getScenarioView(scenario, "PUBLIC", "Campania")
  assert.match(lazio.regionalStep ?? "", /regionale simulata/u)
  assert.match(campania.regionalStep ?? "", /nazionale simulata/u)
  assert.equal(campania.status, lazio.status)
})

test("teplizumab espone l’iter documentato senza applicare il cambio regionale della demo", () => {
  const scenario = getSearchScenario("scenario:teplizumab")
  assert.ok(scenario)
  assert.equal(scenario.enTerm, "teplizumab")
  assert.equal(getScenarioView(scenario, "PUBLIC").showAccessChecklists, false)
  const specialist = getScenarioView(scenario, "SPECIALIST", "Lazio")
  assert.equal(specialist.showAccessChecklists, true)
  assert.equal(specialist.showTechnicalTrials, true)
  assert.equal(specialist.regionalStep, undefined)
})

test("nel diabete di tipo 1 il teplizumab usa la stessa voce della ricerca per principio attivo", () => {
  const teplizumab = t1dIngredients.filter((item) => item.inn === "teplizumab")
  assert.deepEqual(teplizumab, [teplizumabProgress])
  assert.equal(teplizumab[0].status, "EMA_APPROVED_PENDING_IT")
  assert.match(teplizumab[0].indication ?? "", /dallo stadio 2/u)
  assert.ok(t1dIngredients.filter((item) => item.status === "SSN_AVAILABLE").every((item) => item.inn.startsWith("insulina ")))
  assert.equal(searchCatalog("teplizumab").results[0]?.id, "scenario:teplizumab")
})
