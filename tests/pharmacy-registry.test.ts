import { createHash } from "node:crypto"
import { italianRegistryLookup } from "../lib/italian-pharmacy-registry.ts"
import assert from "node:assert/strict"
import { test } from "node:test"
import { frenchRegistryDomains, frenchRegistryStatus } from "../lib/pharmacy-registry.ts"

test("il CSV ufficiale usa soltanto gli hostname esatti della colonna URL", () => {
  const csv = '\uFEFFUrl;"Nom de la pharmacie";Adresse\r\n"https://www.esempio.invalid/vendita";"Nome";"Indirizzo"\r\nhttps://secondo.invalid;Nome;Indirizzo\r\n'
  const domains = frenchRegistryDomains(csv)
  assert.deepEqual([...domains ?? []], ["esempio.invalid", "secondo.invalid"])
  assert.equal(domains?.has("sottodominio.esempio.invalid"), false)
  assert.equal(domains?.has("esempio.invalid.altro"), false)
})

test("una pagina di errore o un elenco illeggibile non produce un esito negativo", () => {
  assert.equal(frenchRegistryDomains("<html>Non disponibile</html>"), null)
  assert.equal(frenchRegistryDomains('Url;"Nom";Adresse\n'), null)
})

test("l’esito distingue corrispondenza esatta, assenza e fonte indisponibile", () => {
  const csv = 'Url;Nom;Adresse\n"https://www.esempio.invalid/vendita";Nome;Indirizzo\n'
  assert.equal(frenchRegistryStatus(csv, "esempio.invalid"), "PRESENTE")
  assert.equal(frenchRegistryStatus(csv, "sottodominio.esempio.invalid"), "NON_PRESENTE")
  assert.equal(frenchRegistryStatus(csv, "altro.invalid"), "NON_PRESENTE")
  assert.equal(frenchRegistryStatus("<html>Errore</html>", "esempio.invalid"), "NON_DISPONIBILE")
})

test("il registro italiano distingue corrispondenza, aggiornamento, assenza e copertura parziale", () => {
  const digest = (domain: string) => createHash("sha256").update(domain).digest("hex")
  const checkedAt = "2026-12-01T10:00:00.000Z"
  const snapshot = {
    checkedAt,
    regions: 21,
    totalRegions: 21,
    domains: [digest("farmacia-esempio.test")],
    updating: [digest("in-aggiornamento.test")],
  }
  const lookup = italianRegistryLookup(snapshot)
  assert.deepEqual(lookup("farmacia-esempio.test"), { status: "PRESENTE", checkedAt })
  assert.equal(lookup("in-aggiornamento.test").status, "IN_AGGIORNAMENTO")
  assert.equal(lookup("farmacia-assente.test").status, "NON_PRESENTE")
  assert.equal(italianRegistryLookup({ ...snapshot, regions: 20 })("farmacia-assente.test").status, "NON_DISPONIBILE")
})
