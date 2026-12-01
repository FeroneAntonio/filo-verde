import assert from "node:assert/strict"
import { test } from "node:test"
import { catalogDetail, catalogEditorial, findAsl, searchCatalog, studiesForEntry } from "../lib/catalog.ts"
import { displayTitle } from "../lib/catalog-types.ts"

test("il diabete di tipo 1 ha la precedenza per nome, codice e sigla", () => {
  for (const query of ["diabete tipo 1", "5A10", "T1D"]) {
    const { results } = searchCatalog(query)
    assert.equal(results[0]?.id, "diabete-1", query)
    assert.equal(catalogDetail(results[0].id)?.kind, "scheda", query)
  }

  assert.equal(searchCatalog("MODY").results[0]?.id, "diabete-altre-forme")
})

test("le voci senza scheda guidata rimandano alle rispettive fonti", () => {
  const sources = new Map(catalogEditorial().fonti.map((source) => [source.id, source]))
  const examples = [
    ["Malattia di Alexander", "orpha:58"],
    ["ORPHA:58", "orpha:58"],
    ["F32", "istat-icd10-2005:F32"],
    ["colera", "istat-icd10-2005:A00"],
  ]

  for (const [query, id] of examples) {
    assert.ok(searchCatalog(query).results.some((entry) => entry.id === id), query)
    const detail = catalogDetail(id)
    assert.ok(detail?.url, query)
    assert.ok(sources.get(detail.src)?.consultato_il, query)
  }

  assert.ok(catalogDetail("orpha:58")?.definitions?.length)
  assert.equal(catalogDetail("orpha:inesistente"), undefined)
})

test("la ricerca pagina risultati distinti e conserva i conteggi di tutti i tipi", () => {
  const query = "diabete"
  const first = searchCatalog(query)
  const next = searchCatalog(query, undefined, 20)
  const orphanet = searchCatalog(query, "orphanet")

  assert.equal(first.results.length, 20)
  assert.equal(next.results.length, 20)
  assert.equal(next.total, first.total)
  assert.equal(new Set([...first.results, ...next.results].map((entry) => entry.id)).size, 40)
  assert.equal(Object.values(first.counts).reduce((sum, count) => sum + count, 0), first.total)
  assert.ok(orphanet.total > 0)
  assert.equal(orphanet.total, first.counts.orphanet)
  assert.deepEqual(orphanet.counts, first.counts)
  assert.ok(orphanet.results.every((entry) => entry.kind === "orphanet"))
  assert.equal(searchCatalog(query, undefined, first.total).results.length, 0)
})

test("i principi attivi rimandano all’anagrafica AIFA", () => {
  const { results } = searchCatalog("paracetamolo", "principio")
  const detail = catalogDetail(results[0].id)

  assert.equal(detail?.kind, "principio")
  assert.equal(detail.title.toLowerCase(), "paracetamolo")
  assert.ok(detail.codes?.includes("N02BE01"))
  assert.ok(searchCatalog("N02BE01", "principio").results.some((entry) => entry.id === detail.id))

  const source = catalogEditorial().fonti.find((item) => item.id === detail.src)
  assert.equal(source?.ente, "AIFA")
  assert.ok(source.url)
  assert.deepEqual(studiesForEntry(detail).studies, [])
  assert.equal(detail.definitions, undefined)
})

test("il comune di Roma restituisce tre ASL con i recapiti della rispettiva edizione", () => {
  const matches = findAsl("  Róma  ")

  assert.deepEqual(matches.map((item) => item.aslName).sort(), ["ROMA 1", "ROMA 2", "ROMA 3"])
  for (const match of matches) {
    assert.equal(match.year, 2024)
    assert.equal(match.office?.year, 2026)
    assert.ok(match.office.address)
    assert.ok(match.office.phone)
    assert.ok(match.office.website)
  }
  assert.deepEqual(findAsl("Comune inesistente"), [])
})

test("lo snapshot guidato conserva lo stato effettivo della sede", () => {
  const detail = catalogDetail("diabete-1")
  assert.ok(detail)
  const { date, studies } = studiesForEntry(detail)
  const study = studies.find((item) => item.id === "NCT07222137")

  assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(study?.italy_cities.find((item) => item.city === "Cagliari")?.reported_statuses, ["NOT_YET_RECRUITING"])
})

test("un principio attivo presente in AIFA compare una sola volta, senza il doppione EMA", () => {
  const result = searchCatalog("brentuximab")
  assert.ok(result.results.some((entry) => entry.kind === "principio"))
  assert.equal(result.results.filter((entry) => entry.kind === "ema").length, 0)
  assert.equal(result.counts.ema, 0)
})

test("formato uniforme dei nomi: maiuscolo e minuscolo diventano iniziale maiuscola", () => {
  assert.equal(displayTitle("BRENTUXIMAB VEDOTIN"), "Brentuximab vedotin")
  assert.equal(displayTitle("brentuximab vedotin"), "Brentuximab vedotin")
  assert.equal(displayTitle("Diabete di tipo 1"), "Diabete di tipo 1")
})

test("il filtro per gruppo separa patologie e principi attivi", () => {
  const principi = searchCatalog("insul", undefined, 0, "principi")
  assert.ok(principi.results.length > 0)
  assert.ok(principi.results.every((entry) => entry.kind === "principio" || entry.kind === "ema"))
  const patologie = searchCatalog("diabete", undefined, 0, "patologie")
  assert.ok(patologie.results.every((entry) => entry.kind !== "principio" && entry.kind !== "ema"))
})
