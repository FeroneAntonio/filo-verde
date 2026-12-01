// Salva un'istantanea datata dei dati pubblici di ClinicalTrials.gov: è il paracadute se la rete cade durante la demo.
// Uso: npm run snapshot
import { rename, writeFile } from "node:fs/promises"
import { catalogEditorial } from "../lib/catalog.ts"
import { getSearchScenario } from "../lib/search-orchestrator.ts"
import { fetchTrialReport, type TrialReport } from "../lib/trials.ts"

const out: Record<string, TrialReport> = {}
for (const sheet of catalogEditorial().schede) {
  if (!sheet.trial_query_en) continue
  const includeHistoryStart = sheet.id === "sla" || sheet.id === "diabete-1"
  const report = await fetchTrialReport(sheet.trial_query_en, "CONDITION", { includeHistoryStart })
  if (includeHistoryStart && !report.historyStart) throw new Error(`Avvio storico non disponibile: ${sheet.id}`)
  out[sheet.id] = { ...report, live: false }
  console.log(`${sheet.name}: ${report.italyTotal} studi in Italia, ${report.italy.length} con centri`)
}
for (const id of ["scenario:tominersen", "scenario:teplizumab"]) {
  const molecule = getSearchScenario(id)
  if (!molecule) throw new Error(`Scenario non disponibile: ${id}`)
  const report = await fetchTrialReport(molecule.enTerm, molecule.searchType, { includeEuropeanStudies: true })
  out[molecule.id] = { ...report, live: false }
  console.log(`${molecule.title}: ${report.italyTotal} studi in Italia, ${report.italy.length} con centri`)
}

const draft = new URL(`../data/snapshot.${process.pid}.tmp`, import.meta.url)
const destination = new URL("../data/snapshot.json", import.meta.url)
await writeFile(draft, JSON.stringify(out))
await rename(draft, destination)
