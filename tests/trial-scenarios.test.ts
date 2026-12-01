import assert from "node:assert/strict"
import { test } from "node:test"
import { POST } from "../app/api/studi/route.ts"
import type { TrialReport } from "../lib/trials.ts"

function request(body: unknown, type = "application/json") {
  return new Request("http://localhost/api/studi", {
    method: "POST",
    headers: { "Content-Type": type },
    body: JSON.stringify(body),
  })
}

test("gli scenari attivi inviano solo termine e geografia predefiniti", async (t) => {
  const calls: URL[] = []
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input)
    calls.push(url)
    if (url.searchParams.get("filter.advanced")?.includes("France")) {
      return Response.json({ studies: [{ protocolSection: {
        identificationModule: { nctId: "NCT00000002" },
        statusModule: { overallStatus: "RECRUITING" },
        contactsLocationsModule: { locations: [{ country: "France", city: "Paris", status: "RECRUITING" }] },
      } }] })
    }
    if (url.searchParams.has("filter.advanced")) {
      return Response.json({ studies: [{ protocolSection: {
        statusModule: { startDateStruct: { date: "2006-07-27", type: "ACTUAL" } },
        designModule: { studyType: "INTERVENTIONAL" },
        contactsLocationsModule: { locations: [{ country: "Italy" }] },
      } }] })
    }
    return Response.json({
      totalCount: 1,
      studies: url.searchParams.get("query.locn") === "Italy" ? [{
        protocolSection: {
          identificationModule: { nctId: "NCT00000001", briefTitle: "Titolo escluso" },
          sponsorCollaboratorsModule: { leadSponsor: { name: "Promotore escluso" } },
          statusModule: {
            overallStatus: "COMPLETED",
            startDateStruct: { date: "2023-01-01", type: "ACTUAL" },
            primaryCompletionDateStruct: { date: "2025-01-01", type: "ACTUAL" },
          },
          designModule: { phases: ["PHASE2"], studyType: "INTERVENTIONAL" },
          contactsLocationsModule: {
            locations: [
              { city: "Rome", country: "Italy", status: "ACTIVE_NOT_RECRUITING" },
              { city: "Paris", country: "France", status: "COMPLETED" },
              { city: "Vienna", country: "Austria" },
              { city: "London", country: "United Kingdom" },
            ],
          },
        },
      }] : [],
    })
  })

  for (const [id, field, term, overallFilter] of [
    ["diabete-1", "query.cond", "Type 1 Diabetes Mellitus", "RECRUITING"],
    ["scenario:sla", "query.cond", "Amyotrophic Lateral Sclerosis", "RECRUITING"],
    ["scenario:tominersen", "query.intr", "tominersen", null],
    ["scenario:teplizumab", "query.intr", "teplizumab", null],
  ] as const) {
    calls.length = 0
    const response = await POST(request({ id }))
    assert.equal(response.status, 200)
    assert.equal(response.headers.get("cache-control"), "no-store")
    const report: TrialReport = await response.json()
    assert.equal(report.condition, term)
    assert.equal(report.live, true)
    assert.ok(!Number.isNaN(Date.parse(report.fetchedAt)))
    assert.equal(report.europeanStudies?.[0]?.id, field === "query.cond" ? undefined : "NCT00000002")
    assert.equal(report.italy[0]?.overallStatus, "COMPLETED")
    assert.equal(report.italy[0]?.startType, "ACTUAL")
    assert.deepEqual(report.italy[0]?.primaryCompletion, { date: "2025-01-01", type: "ACTUAL" })
    assert.equal(report.italy[0]?.centres[0]?.status, "ACTIVE_NOT_RECRUITING")
    assert.equal(report.italy[0]?.centres[0]?.city, "Roma")
    assert.deepEqual(report.italy[0]?.europeanCentres?.map((centre) => centre.country), ["Francia", "Austria"])
    assert.equal(report.italy[0]?.europeanCentres?.[1].status, undefined)
    assert.doesNotMatch(JSON.stringify(report), /Titolo escluso|Promotore escluso|London/u)

    const reportCalls = calls.filter((url) => !url.searchParams.has("filter.advanced"))
    const europeanCalls = calls.filter((url) => url.searchParams.get("filter.advanced")?.includes("France"))
    assert.equal(europeanCalls.length, field === "query.cond" ? 0 : 1)
    for (const url of europeanCalls) {
      assert.equal(url.searchParams.get("query.intr"), term)
      assert.equal(url.searchParams.get("filter.overallStatus"), "RECRUITING")
    }
    const historicalCalls = calls.filter((url) => url.searchParams.has("filter.advanced") && !europeanCalls.includes(url))
    assert.deepEqual(reportCalls.map((url) => url.searchParams.get("query.locn")),
      ["Italy", "Germany", "France", "Spain", "Netherlands", "Belgium"])
    assert.equal(historicalCalls.length, field === "query.cond" ? 1 : 0)
    assert.equal(report.historyStart, field === "query.cond" ? "2006-07-27" : undefined)
    for (const url of historicalCalls) {
      assert.equal(url.origin, "https://clinicaltrials.gov")
      assert.equal(url.pathname, "/api/v2/studies")
      assert.deepEqual(Object.fromEntries(url.searchParams), {
        "query.cond": term,
        "query.locn": "Italy",
        "filter.advanced": "AREA[StudyType]INTERVENTIONAL AND AREA[StartDateType]ACTUAL AND AREA[LocationCountry]Italy",
        sort: "StartDate:asc",
        fields: "StudyType,StartDate,StartDateType,LocationCountry",
        pageSize: "1",
      })
    }
    for (const url of reportCalls) {
      assert.equal(url.origin, "https://clinicaltrials.gov")
      assert.equal(url.searchParams.get(field), term)
      assert.equal(url.searchParams.get(field === "query.cond" ? "query.intr" : "query.cond"), null)
      assert.equal(url.searchParams.get("filter.overallStatus"), overallFilter)
      if (url.searchParams.get("query.locn") === "Italy") assert.match(url.searchParams.get("fields") ?? "", /PrimaryCompletionDateType/u)
      assert.doesNotMatch(url.searchParams.get("fields") ?? "", /title|sponsor|contact|email|phone/iu)
    }
  }
})

test("gli scenari inattivi e le richieste non conformi non interrogano il registro", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({ studies: [] }))
  for (const body of [
    { id: "scenario:emicrania" },
    { id: "scenario:brentuximab-vedotin" },
    { id: "termine arbitrario" },
    { id: "scenario:sla", region: "Lazio" },
    { id: "scenario:tominersen", q: "testo da non inoltrare" },
    { id: 123 },
    { id: ["scenario:sla"] },
    ["scenario:sla"],
    {},
  ]) {
    const response = await POST(request(body))
    assert.equal(response.status, 400, JSON.stringify(body))
    assert.equal(response.headers.get("cache-control"), "no-store")
  }
  assert.equal((await POST(request({ id: "scenario:sla" }, "text/plain"))).status, 415)
  assert.equal(fetchMock.mock.callCount(), 0)
})

test("il ripiego datato mantiene stati e sedi degli studi degli scenari", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({}, { status: 503 }))

  for (const id of ["diabete-1", "scenario:sla", "scenario:tominersen", "scenario:teplizumab"]) {
    const response = await POST(request({ id }))
    assert.equal(response.status, 200)
    const report: TrialReport = await response.json()
    assert.equal(report.live, false)
    assert.ok(!Number.isNaN(Date.parse(report.fetchedAt)))
    assert.ok(report.italy.length > 0)
    assert.ok(report.italy.some((study) => study.europeanCentres?.length))
    if (id === "scenario:sla" || id === "diabete-1") assert.match(report.historyStart ?? "", /^\d{4}(?:-\d{2}){0,2}$/u)
    if (id === "scenario:tominersen") {
      assert.equal(report.historyStart, undefined)
      assert.ok(report.italy.some((study) => study.overallStatus === "COMPLETED"))
    }
  }
})

test("la ricerca storica caduta usa la data salvata con la lista attiva ancora disponibile", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const url = new URL(input)
    return url.searchParams.has("filter.advanced")
      ? new Response(null, { status: 503 })
      : Response.json({ totalCount: 0, studies: [] })
  })
  const response = await POST(request({ id: "scenario:sla" }))
  assert.equal(response.status, 200)
  const report: TrialReport = await response.json()
  assert.equal(report.live, true)
  assert.equal(report.italyTotal, 0)
  assert.match(report.historyStart ?? "", /^\d{4}(?:-\d{2}){0,2}$/u)
})
