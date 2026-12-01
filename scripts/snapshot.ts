// Salva un'istantanea datata dei dati pubblici di ClinicalTrials.gov: è il paracadute se la rete cade durante la demo.
// Uso: npm run snapshot
import { rename, writeFile } from "node:fs/promises"
import { catalogEditorial } from "../lib/catalog.ts"
import { getSearchScenario } from "../lib/search-orchestrator.ts"
import { fetchTrialReport, type TrialReport } from "../lib/trials.ts"

const out: Record<string, TrialReport> = {}
for (const sheet of catalogEditorial().schede) {
  if (!sheet.trial_query_en) continue
  const includeHistoryStart = sheet.id === "sla"
  const report = await fetchTrialReport(sheet.trial_query_en, "CONDITION", { includeHistoryStart })
  if (includeHistoryStart && !report.historyStart) throw new Error("Avvio storico SLA non disponibile")
  out[sheet.id] = { ...report, live: false }
  console.log(`${sheet.name}: ${report.italyTotal} studi in Italia, ${report.italy.length} con centri`)
}
const molecule = getSearchScenario("scenario:tominersen")
if (!molecule || molecule.status !== "CLINICAL_TRIAL_ONLY" || !molecule.enTerm) {
  throw new Error("Scenario tominersen non disponibile")
}
const report = await fetchTrialReport(molecule.enTerm, molecule.searchType)
out[molecule.id] = { ...report, live: false }
console.log(`${molecule.title}: ${report.italyTotal} studi in Italia, ${report.italy.length} con centri`)

const draft = new URL(`../data/snapshot.${process.pid}.tmp`, import.meta.url)
const destination = new URL("../data/snapshot.json", import.meta.url)
await writeFile(draft, JSON.stringify(out))
await rename(draft, destination)
