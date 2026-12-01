import assert from "node:assert/strict"
import { test } from "node:test"
import { catalogDetail, studiesForEntry } from "../lib/catalog.ts"
import { moleculeKey, resolveEntry } from "../lib/regulatory.ts"

test("INN inglese e nome italiano danno la stessa chiave", () => {
  assert.equal(moleculeKey("insulin human"), moleculeKey("INSULINA UMANA"))
  assert.equal(moleculeKey("colistimethate sodium"), moleculeKey("COLISTIMETATO SODICO"))
})

test("diabete di tipo 1: caso 1 dai legami curati (insuline presenti nelle liste AIFA)", () => {
  const entry = catalogDetail("diabete-1")!
  const result = resolveEntry(entry, studiesForEntry(entry).studies, ["type 1 diabetes"])
  assert.equal(result.primary, "SSN_AVAILABLE")
  assert.ok(result.available.every((item) => /insulin/u.test(item.inn)))
  assert.ok(result.trials.total > 0)
})

test("malattia rara senza farmaci né studi collegati: caso 4, centri di riferimento", () => {
  const entry = catalogDetail("orpha:58")!
  assert.equal(resolveEntry(entry, studiesForEntry(entry).studies, []).primary, "REFERENCE_CENTERS_ONLY")
})

test("una molecola senza autorizzazioni o studi documentati rimanda ai centri di riferimento", () => {
  const entry = { id: "principio-di-test", title: "Principio attivo sintetico per il test", kind: "principio", src: "aifa-pa" } as const
  assert.equal(resolveEntry(entry, [], []).primary, "REFERENCE_CENTERS_ONLY")
})
