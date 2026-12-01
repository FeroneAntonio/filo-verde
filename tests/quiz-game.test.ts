import { test } from "node:test"
import assert from "node:assert/strict"
import { checkAd, findSignalSpans } from "../lib/ad-check.ts"
import { quiz } from "../lib/content.ts"
import { fragmentSpans, maxPoints, scoreAd } from "../lib/quiz-game.ts"

test("gli span conservano testo, livello e regole del motore e restano dentro un frammento", () => {
  for (const item of quiz) {
    assert.equal(item.fragments.join(""), item.text, item.id)
    const spans = findSignalSpans(item.text, item.kind)
    const signals = new Map(checkAd(item.text, item.kind).signals.map(({ id, level }) => [id, level]))
    assert.deepEqual(new Set(spans.map(({ id }) => id)), new Set(signals.keys()), item.id)
    for (const span of spans) {
      assert.equal(item.text.slice(span.start, span.end), span.match, item.id)
      assert.equal(span.level, signals.get(span.id))
    }
    assert.deepEqual(fragmentSpans(item).flat(), spans, item.id)
  }
  const split = { ...quiz[2], fragments: ["Ciao! Ho anti", "biotici originali, spedizione discreta in 24 ore. Pagamento con ricarica, solo oggi sconto del 70%."] }
  assert.throws(() => fragmentSpans(split), /Segnale diviso tra frammenti/)
})

test("trovare tutti i segnali o lasciare vuoti i casi senza segnali completa il filo a 15", () => {
  const perfect = quiz.map((item) => {
    const selected = new Set(fragmentSpans(item).flatMap((signals, index) => signals.length ? [index] : []))
    const result = scoreAd(item, selected)
    assert.equal(result.recognized, true)
    assert.deepEqual(result.extra, [])
    assert.deepEqual(result.missed, [])
    return result
  })
  assert.deepEqual(perfect.map(({ found }) => found.length), [2, 0, 5, 2, 0, 4])
  assert.deepEqual(perfect.map(({ points }) => points), [2, 1, 5, 2, 1, 4])
  assert.equal(perfect.reduce((total, { points }) => total + points, 0), maxPoints(quiz))
  assert.equal(maxPoints(quiz), 15)
})

test("un frammento in più non toglie punti e più occorrenze della stessa regola valgono una volta", () => {
  assert.deepEqual(scoreAd(quiz[2], new Set()).found, [])
  assert.equal(scoreAd(quiz[2], new Set()).points, 0)
  assert.equal(scoreAd(quiz[2], new Set()).recognized, false)
  assert.equal(scoreAd(quiz[1], new Set([0])).recognized, false)
  assert.deepEqual(scoreAd(quiz[3], new Set([3])).found, ["miracolo"])
  const result = scoreAd(quiz[3], new Set([0, 2, 3]))
  assert.deepEqual(result.found, ["miracolo"])
  assert.deepEqual(result.missed, ["cura"])
  assert.deepEqual(result.extra, [2])
  assert.equal(result.points, 1)
  assert.equal(result.recognized, true)
})

test("gli span rispettano il limite di 2000 caratteri e il tipo di prodotto", () => {
  const text = `antibiotici senza ricetta. ${"a".repeat(2000)} solo oggi`
  assert.deepEqual(findSignalSpans(text, "medicinale").map(({ id }) => id), ["categorie", "ricetta"])
  assert.deepEqual(findSignalSpans(text, "integratore"), [])
})
