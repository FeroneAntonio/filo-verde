import assert from "node:assert/strict"
import { test } from "node:test"
import { daysBetween, localDate, observedTimeline } from "../lib/research-timeline.ts"
import type { Study } from "../lib/trials.ts"

const recruiting: Study = {
  id: "NCT00000001", type: "INTERVENTIONAL", phases: ["PHASE2"], overallStatus: "RECRUITING",
  start: "2026-01-01", startType: "ACTUAL", primaryCompletion: { date: "2027-01-01", type: "ESTIMATED" },
  centres: [{ facility: "Sede pubblica", city: "Roma", country: "Italia", recruiting: true }],
}

test("conta giorni UTC e rifiuta date impossibili", () => {
  assert.equal(daysBetween("2024-02-28", "2024-03-01"), 2)
  assert.equal(daysBetween("2026-09", "2026-12-01"), 91)
  assert.equal(daysBetween("2026-02-29", "2026-03-01"), undefined)
})

test("distingue avvio effettivo, data prevista e previsione superata", () => {
  assert.deepEqual(observedTimeline(recruiting, "2026-12-01"), { elapsedDays: 334, remainingDays: 31 })
  assert.equal(observedTimeline(recruiting, "2027-03-01").remainingDays, undefined)
  assert.equal(observedTimeline({ ...recruiting, startType: "ESTIMATED" }, "2026-12-01").elapsedDays, undefined)
  assert.equal(observedTimeline({ ...recruiting, primaryCompletion: { date: "2027-01-01", type: "ACTUAL" } }, "2026-12-01").remainingDays, undefined)
})

test("il giorno corrente usa il fuso italiano", () => {
  assert.equal(localDate(new Date("2026-11-30T23:10:00.000Z")), "2026-12-01")
})
