import { test } from "node:test"
import assert from "node:assert/strict"
import { checkAd } from "../lib/ad-check.ts"
import { quiz } from "../lib/content.ts"

test("un integratore con etichetta non viene giudicato per l’assenza di ricetta o di logo", () => {
  const result = checkAd("Integratore alimentare di vitamina C. Etichetta disponibile, senza ricetta e senza logo comune.", "integratore")
  assert.equal(result.level, "nessuno")
})

test("le promesse di cura di un integratore sono distinte dai controlli sui medicinali", () => {
  const ids = checkAd("Integratore che guarisce l’ansia, senza ricetta. Scrivimi in privato e paga con ricarica.", "integratore")
    .signals.map((signal) => signal.id)
  assert.deepEqual(ids, ["cura", "privato", "pagamento"])
})

test("parole generiche e forma del prodotto non fanno presumere l’obbligo di ricetta", () => {
  assert.equal(checkAd("Capsule dimagranti senza ricetta, formato da 30 unità.").level, "nessuno")
  assert.equal(checkAd("Medicinale da banco senza ricetta, riportato nella pagina dei prodotti SOP.", "medicinale").level, "nessuno")
})

test("i riferimenti espliciti a prodotti soggetti a prescrizione fanno scattare il controllo", () => {
  for (const kind of ["incerto", "medicinale"] as const) {
    const ids = checkAd("Antibiotici senza ricetta.", kind).signals.map((signal) => signal.id)
    assert.deepEqual(ids, ["ricetta", "categorie"])
  }
})

test("una promessa terapeutica con tipo non chiaro non classifica il prodotto", () => {
  const result = checkAd("Capsule che curano la depressione.")
  assert.deepEqual(result.signals.map((signal) => signal.id), ["cura"])
  assert.match(result.signals[0].why, /Se il prodotto è un integratore/u)
  assert.equal(checkAd("Integratore di vitamine. Non cura malattie.", "integratore").level, "nessuno")
})

test("l’allenamento rispetta la categoria dichiarata per ogni annuncio", () => {
  for (const item of quiz) assert.equal(checkAd(item.text, item.kind).level !== "nessuno", item.risky, item.id)
})
