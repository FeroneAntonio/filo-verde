import { test } from "node:test"
import assert from "node:assert/strict"
import { checkAd } from "../lib/ad-check.ts"
import { buildIcs, isValidDate } from "../lib/calendar.ts"
import { checkDomain, quiz } from "../lib/content.ts"
import { cityInRegion } from "../lib/conditions.ts"
import { fetchTrialReport, normalizeStudy, topPhase } from "../lib/trials.ts"

test("annuncio con più segnali gravi → livello alto", () => {
  const r = checkAd("Antibiotici senza ricetta, scrivimi in privato. Pago con ricarica.", "medicinale")
  assert.equal(r.level, "alto")
  for (const id of ["ricetta", "privato", "pagamento", "categorie"]) assert.ok(r.signals.some((s) => s.id === id), id)
})
test("annuncio regolare → nessun segnale", () => {
  assert.equal(checkAd("Farmacia con logo comune, prodotti da banco, chiedi al tuo farmacista.").level, "nessuno")
})
test("sconto alto e fretta → medio", () => {
  const r = checkAd("Solo oggi sconto del 70% su tutto")
  assert.equal(r.level, "medio")
  assert.ok(r.signals.some((s) => s.id === "sconto") && r.signals.some((s) => s.id === "urgenza"))
})
test("sconto basso non è un segnale", () => assert.equal(checkAd("sconto del 10% in farmacia").level, "nessuno"))
test("testo lunghissimo viene troncato senza errori", () => assert.ok(checkAd("a".repeat(100000))))
test("il quiz è coerente con il motore: ogni annuncio rischioso ha almeno un segnale", () => {
  for (const q of quiz) assert.equal(checkAd(q.text, q.kind).level !== "nessuno", q.risky, q.id)
})

test("verifica domini simulati", () => {
  assert.equal(checkDomain("farmacia-demo.test"), "match")
  assert.equal(checkDomain("https://www.negozio-demo.test/offerte"), "absent")
  assert.equal(checkDomain("archivio-demo.test"), "unavailable")
  assert.equal(checkDomain("esempio.it"), "unsupported")
  assert.equal(checkDomain("<script>"), "invalid")
  assert.equal(checkDomain("user:pass@farmacia-demo.test"), "invalid")
})

test("calendario .ics valido con allarme", () => {
  const ics = buildIcs({ title: "Rinnovo piano terapeutico", date: "2027-03-15", daysBefore: 7 }, new Date("2026-12-01T10:00:00Z"))
  assert.match(ics, /BEGIN:VCALENDAR\r\n/)
  assert.match(ics, /DTSTART;VALUE=DATE:20270315/)
  assert.match(ics, /DTEND;VALUE=DATE:20270316/)
  assert.match(ics, /TRIGGER:-P7D/)
})
test("calendario: caratteri speciali escapati, date non valide rifiutate", () => {
  assert.ok(buildIcs({ title: "Visita; controllo, ore 9", date: "2027-01-31", daysBefore: 3 }).includes("SUMMARY:Visita\\; controllo\\, ore 9"))
  assert.equal(isValidDate("2027-02-30"), false)
  assert.throws(() => buildIcs({ title: "x", date: "domani", daysBefore: 1 }))
})

test("città nella regione", () => {
  assert.ok(cityInRegion("Milan", "Lombardia"))
  assert.ok(!cityInRegion("Milan", "Lazio"))
  assert.ok(cityInRegion("Pozzilli", "Molise"))
  assert.ok(!cityInRegion("Pozzilli", "Campania"))
  assert.ok(!cityInRegion("Romano di Lombardia", "Lazio"))
  assert.ok(cityInRegion("L’Aquila", "Abruzzo"))
})

test("normalizzazione studio: solo centri italiani, fase più avanzata", () => {
  const s = normalizeStudy({ protocolSection: {
    identificationModule: { nctId: "NCT00000001" },
    designModule: { studyType: "INTERVENTIONAL", phases: ["PHASE1", "PHASE2"] },
    contactsLocationsModule: { locations: [
      { facility: "Ospedale A", city: "Rome", country: "Italy", status: "RECRUITING" },
      { facility: "Hospital B", city: "Berlin", country: "Germany", status: "RECRUITING" },
    ] },
  } })
  assert.equal(s.centres.length, 1)
  assert.equal(topPhase(s), "PHASE2")
})


test("la risposta italiana resta disponibile se un confronto UE fallisce", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: string) => {
    const country = new URL(input).searchParams.get("query.locn")
    if (country === "Germany") return new Response(null, { status: 429 })
    return Response.json({ studies: [], totalCount: country === "Italy" ? 7 : 3 })
  })
  const report = await fetchTrialReport("Type 1 Diabetes Mellitus")
  assert.equal(report.italyTotal, 7)
  assert.equal(report.live, true)
  assert.equal(report.europe.length, 4)
  assert.ok(report.europe.every((country) => country.country !== "Germany" && country.total === 3))
})
