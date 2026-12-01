import { cityCoordinates, rankByDistance } from "../lib/geo.ts"
import { teplizumabProgress } from "../lib/t1d-ingredients.ts"
import { scenarioReferences } from "../lib/search-references.ts"
import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildIngredientProgress, primaryCompletionNote, sortIngredientTrialSites,
  type IngredientProgress, type IngredientStageId, type IngredientTimeline,
} from "../lib/molecule-progress.ts"
import type { Centre, Phase, Study } from "../lib/trials.ts"

function trial(id: string, phases: Phase[], fields: Partial<Study> = {}): Study {
  return { id, phases, overallStatus: "RECRUITING", type: "INTERVENTIONAL", centres: [], ...fields }
}

function stage(timeline: IngredientTimeline, id: IngredientStageId) {
  return timeline.stages.find((item) => item.id === id)?.state
}

test("una patologia conserva timeline distinte raggruppate per stato, fase e nome", () => {
  const items = [
    { inn: "zeta", status: "SSN_AVAILABLE" },
    { inn: "beta", status: "CLINICAL_TRIAL_ONLY", trials: [trial("NCT20", ["PHASE2"])] },
    { inn: "delta", status: "EMA_APPROVED_PENDING_IT" },
    { inn: "alfa", status: "SSN_AVAILABLE" },
    { inn: "gamma", status: "CLINICAL_TRIAL_ONLY", trials: [trial("NCT33", ["PHASE3"])] },
    { inn: "ambra", status: "CLINICAL_TRIAL_ONLY", trials: [trial("NCT31", ["PHASE3"])] },
    { inn: "iota", status: "CLINICAL_TRIAL_ONLY", trials: [trial("NCT10", ["EARLY_PHASE1"])] },
  ] satisfies IngredientProgress[]

  const groups = buildIngredientProgress(items)
  assert.deepEqual(groups.map(({ status, subgroups }) => [
    status, subgroups.map(({ phase, molecules }) => [phase, molecules.map(({ inn }) => inn)]),
  ]), [
    ["SSN_AVAILABLE", [[undefined, ["alfa", "zeta"]]]],
    ["EMA_APPROVED_PENDING_IT", [[undefined, ["delta"]]]],
    ["CLINICAL_TRIAL_ONLY", [[3, ["ambra", "gamma"]], [2, ["beta"]], [1, ["iota"]]]],
  ])

  const [ambra, gamma] = groups[2].subgroups[0].molecules
  assert.notStrictEqual(ambra.stages, gamma.stages)
  assert.equal(ambra.anchorStudy?.id, "NCT31")
  assert.equal(gamma.anchorStudy?.id, "NCT33")
  assert.equal(stage(ambra, "phase3"), "current")
  assert.equal(stage(groups[2].subgroups[1].molecules[0], "phase3"), "future")
  assert.equal(items[0].inn, "zeta")
})

test("SSN resta allo stadio finale con sorveglianza di fase 4 e ricerca su altre indicazioni", () => {
  const phase4 = trial("NCT44", ["PHASE4"], {
    primaryCompletion: { date: "2029-01", type: "ESTIMATED" },
  })
  const phase2 = trial("NCT22", ["PHASE2"])
  const [group] = buildIngredientProgress([{
    inn: "principio a", status: "SSN_AVAILABLE", trials: [phase2, phase4],
  }])
  const [item] = group.subgroups[0].molecules

  assert.deepEqual(item.stages.map(({ state }) => state), [
    "complete", "complete", "complete", "complete", "complete", "current",
  ])
  assert.equal(item.phase, undefined)
  assert.deepEqual(item.phase4Studies, [phase4])
  assert.equal(item.anchorStudy, phase4)
  assert.match(primaryCompletionNote, /non indica quando/u)
})

test("la data viene dal trial reclutante più avanzato, con spareggi deterministici", () => {
  const oldPhase4 = trial("NCT04", ["PHASE4"], { overallStatus: "COMPLETED" })
  const future = trial("NCT01", ["PHASE3"], {
    overallStatus: "NOT_YET_RECRUITING", primaryCompletion: { date: "2027-01" },
  })
  const lower = trial("NCT02", ["PHASE2"], { primaryCompletion: { date: "2026-03" } })
  const later = trial("NCT06", ["PHASE3"], { primaryCompletion: { date: "2028-07" } })
  const missingDate = trial("NCT00", ["PHASE3"])
  const earliest = trial("NCT08", ["PHASE2", "PHASE3"], {
    start: "2024-06-01", primaryCompletion: { date: "2027-10", type: "ESTIMATED" },
  })
  const sameDateLaterStart = trial("NCT03", ["PHASE3"], {
    start: "2025-01-01", primaryCompletion: { date: "2027-10" },
  })
  const sameDatesLaterId = trial("NCT09", ["PHASE3"], {
    start: "2024-06-01", primaryCompletion: { date: "2027-10" },
  })
  const [group] = buildIngredientProgress([{
    inn: "principio b", status: "CLINICAL_TRIAL_ONLY",
    trials: [future, lower, oldPhase4, later, missingDate, sameDatesLaterId, sameDateLaterStart, earliest],
  }])
  const [item] = group.subgroups[0].molecules
  assert.equal(item.anchorStudy, earliest)
  assert.equal(item.phase, 3)
  assert.equal(item.documentedPhase, undefined)
})

test("uno studio storico documenta la fase senza descriverla come in corso", () => {
  const completed = trial("NCT21", ["PHASE2"], { overallStatus: "COMPLETED" })
  const planned = trial("NCT31", ["PHASE3"], {
    overallStatus: "NOT_YET_RECRUITING", startType: "ESTIMATED",
  })
  const [group] = buildIngredientProgress([{
    inn: "principio c", status: "CLINICAL_TRIAL_ONLY", trials: [planned, completed],
  }])
  const [subgroup] = group.subgroups
  const [item] = subgroup.molecules
  assert.equal(subgroup.phase, undefined)
  assert.equal(item.documentedPhase, 2)
  assert.equal(item.anchorStudy, undefined)
  assert.equal(stage(item, "phase1"), "unknown")
  assert.equal(stage(item, "phase2"), "complete")
  assert.equal(stage(item, "phase3"), "unknown")
  assert.ok(!item.stages.some(({ state }) => state === "current"))
})

test("le anagrafiche AIFA e le autorizzazioni EMA senza riscontro italiano mantengono lo stato incerto", () => {
  const [pending, unverified, listed] = buildIngredientProgress([
    { inn: "a", status: "AIFA_LISTED" },
    { inn: "b", status: "EMA_AUTHORISED_IT_UNVERIFIED" },
    { inn: "c", status: "EMA_APPROVED_PENDING_IT" },
  ]).map((group) => group.subgroups[0].molecules[0])

  assert.equal(stage(pending, "ema"), "complete")
  assert.equal(stage(pending, "aifa"), "current")
  assert.equal(stage(unverified, "ema"), "complete")
  assert.equal(stage(unverified, "aifa"), "unknown")
  assert.ok(listed.stages.every(({ state }) => state === "unknown"))
  assert.match(listed.evidenceNote ?? "", /Per verificare rimborso/u)
})

test("studi reclutanti e sedi sono ordinati per distanza locale con distanze ignote in coda", () => {
  function centre(city: string, country = "Italia", recruiting = true): Centre {
    return { city, country, facility: "Sede " + city, recruiting }
  }
  const near = trial("NCT30", ["PHASE2"], {
    centres: [centre("Napoli"), centre("Roma", "Italia", false)],
    europeanCentres: [centre("Parigi", "Francia")],
  })
  const far = trial("NCT20", ["PHASE3"], { centres: [centre("Milano")] })
  const unlocated = trial("NCT10", ["PHASE3"], { centres: [centre("Comune non indicizzato")] })
  const completed = trial("NCT05", ["PHASE3"], {
    overallStatus: "COMPLETED", centres: [centre("Roma")],
  })
  const [first, second, third] = sortIngredientTrialSites([unlocated, far, near, completed], [41.9028, 12.4964])
  assert.equal(first.study, near)
  assert.equal(first.km, 0)
  assert.deepEqual(first.sites.map(({ centre, km }) => [centre.city, km]), [
    ["Roma", 0], ["Napoli", 188], ["Parigi", undefined],
  ])
  assert.equal(first.sites[0].centre.recruiting, false)
  assert.equal(second.study, far)
  assert.equal(third.study, unlocated)
  assert.equal(third.km, undefined)
  assert.deepEqual(near.centres.map(({ city }) => city), ["Napoli", "Roma"])
  assert.deepEqual(sortIngredientTrialSites([near, far]).map(({ study }) => study.id), ["NCT20", "NCT30"])
})

test("la timeline riempie le fasi documentate e non deduce quelle mancanti", () => {
  const [research] = buildIngredientProgress([{
    inn: "a", status: "CLINICAL_TRIAL_ONLY",
    trials: [trial("NCT20", ["PHASE2"], { overallStatus: "COMPLETED" }), trial("NCT30", ["PHASE3"])],
  }])[0].subgroups[0].molecules
  assert.deepEqual(research.stages.map(({ state }) => state), ["unknown", "complete", "current", "future", "future", "future"])

  const [pending] = buildIngredientProgress([{
    inn: "b", status: "EMA_APPROVED_PENDING_IT",
    stageEvidence: { phase2: { text: "Fase conclusa", href: "https://example.test", source: "Registro di prova" } },
  }])[0].subgroups[0].molecules
  assert.deepEqual(pending.stages.map(({ state }) => state), ["unknown", "complete", "unknown", "complete", "current", "future"])
})

test("i centri SLA più vicini cambiano con il comune del profilo", () => {
  const centres = [...scenarioReferences.slaCentres, { city: "Comune senza coordinate", coordinates: undefined }]
  for (const city of ["Napoli", "Roma", "Bari"]) {
    const origin = cityCoordinates(city)
    assert.ok(origin)
    const ranked = rankByDistance(centres, origin, (centre) => centre.coordinates ?? cityCoordinates(centre.city))
    assert.equal(ranked[0].item.city, city)
    assert.equal(ranked.at(-1)?.km, undefined)
    for (let index = 1; index < ranked.length; index++) {
      assert.ok((ranked[index - 1].km ?? Infinity) <= (ranked[index].km ?? Infinity))
    }
  }
})

test("teplizumab mostra lo sviluppo clinico raggiunto e la tappa AIFA attuale", () => {
  const [item] = buildIngredientProgress([teplizumabProgress])[0].subgroups[0].molecules
  assert.deepEqual(item.stages.map(({ state }) => state), ["complete", "complete", "complete", "complete", "current", "future"])
  assert.match(item.stageEvidence?.phase2?.text ?? "", /si basa l’autorizzazione/u)
  assert.match(item.stageEvidence?.phase3?.text ?? "", /stadio 3 di recente esordio/u)
})
