import assert from "node:assert/strict"
import { test } from "node:test"
import { fetchIngredientStudies, matchIngredientStudy } from "../lib/ingredient-trials.ts"

function fixture({
  condition = "Migraine Disorders",
  intervention = "Erenumab",
  otherNames = [] as string[],
  interventionType = "DRUG",
  status = "RECRUITING",
  phases = ["PHASE3"],
  type = "INTERVENTIONAL",
  country = "Italy",
  id = "NCT00000001",
} = {}) {
  return { protocolSection: {
    identificationModule: { nctId: id, briefTitle: "Titolo escluso" },
    conditionsModule: { conditions: [condition] },
    armsInterventionsModule: { interventions: [{ type: interventionType, name: intervention, otherNames }] },
    statusModule: {
      overallStatus: status,
      primaryCompletionDateStruct: { date: "2028-05-04", type: "ESTIMATED", extra: "Campo escluso" },
    },
    designModule: { studyType: type, phases },
    contactsLocationsModule: { locations: [{ country, city: "Rome", facility: "Centro sintetico", status: "RECRUITING" }] },
    sponsorCollaboratorsModule: { leadSponsor: { name: "Promotore escluso" } },
  } }
}

test("mantiene solo studi con condizione e principio attivo esatti o alias curati", () => {
  const match = matchIngredientStudy("erenumab", fixture({ condition: "  episodic   migraine ", intervention: "amg334" }))
  assert.equal(match?.id, "NCT00000001")
  assert.equal(match.centres[0]?.city, "Roma")
  assert.deepEqual(match.primaryCompletion, { date: "2028-05-04", type: "ESTIMATED" })
  assert.doesNotMatch(JSON.stringify(match), /Titolo escluso|Promotore escluso|Campo escluso|amg334/iu)
  assert.ok(matchIngredientStudy("masitinib", fixture({ condition: "ALS", intervention: "Masitinib (6.0)" })))
  assert.ok(matchIngredientStudy("pridopidine", fixture({ condition: "Amyotrophic Lateral Sclerosis", intervention: "Pridopidine" })))
  assert.ok(matchIngredientStudy("riluzolo", fixture({ condition: "ALS", intervention: "Riluzole" })))
  assert.equal(matchIngredientStudy("erenumab", fixture({ condition: "Possible non-migraine headache" })), undefined)
  assert.equal(matchIngredientStudy("erenumab", fixture({ intervention: "Erenumab matching placebo" })), undefined)
  assert.equal(matchIngredientStudy("erenumab", fixture({ interventionType: "DEVICE" })), undefined)
})

test("conserva lo stato di fase 4 e limita gli studi alla ricerca interventistica con sedi UE", () => {
  const completed = matchIngredientStudy("erenumab", fixture({ status: "COMPLETED", phases: ["PHASE4"], country: "France" }))
  assert.equal(completed?.overallStatus, "COMPLETED")
  assert.deepEqual(completed.phases, ["PHASE4"])
  assert.equal(completed.centres.length, 0)
  assert.equal(completed.europeanCentres?.[0]?.country, "Francia")
  assert.equal(matchIngredientStudy("erenumab", fixture({ status: "COMPLETED" })), undefined)
  assert.equal(matchIngredientStudy("erenumab", fixture({ type: "OBSERVATIONAL" })), undefined)
  assert.equal(matchIngredientStudy("erenumab", fixture({ country: "United States" })), undefined)
})

test("l’importazione invia solo query predefinite, segue le pagine e deduplica gli NCT", async (t) => {
  const requests: URL[] = []
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input)
    requests.push(url)
    const match = fixture({ condition: "ALS", intervention: "Riluzole" })
    return url.searchParams.has("pageToken")
      ? Response.json({ studies: [match] })
      : Response.json({ studies: [match, fixture({ condition: "ALS", intervention: "Placebo" })], nextPageToken: "page-two" })
  })

  assert.deepEqual((await fetchIngredientStudies("riluzolo")).map((study) => study.id), ["NCT00000001"])
  assert.equal(requests.length, 2)
  for (const url of requests) {
    assert.equal(url.origin, "https://clinicaltrials.gov")
    assert.equal(url.searchParams.get("query.cond"), "Amyotrophic Lateral Sclerosis")
    assert.equal(url.searchParams.get("query.intr"), "riluzole")
    assert.doesNotMatch(url.searchParams.get("fields") ?? "", /title|sponsor|contact|email|phone/iu)
  }
  assert.equal(requests[1].searchParams.get("pageToken"), "page-two")
})
