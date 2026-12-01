// Salva un'istantanea datata dei dati pubblici di ClinicalTrials.gov: è il paracadute se la rete cade durante la demo.
// Uso: node --experimental-strip-types scripts/snapshot.ts
import { writeFile } from "node:fs/promises"
import { conditions } from "../lib/conditions.ts"
import { fetchTrialReport } from "../lib/trials.ts"

const out: Record<string, unknown> = {}
for (const c of conditions) {
  const report = await fetchTrialReport(c.query)
  out[c.id] = { ...report, live: false }
  console.log(`${c.short}: ${report.italyTotal} studi in Italia, ${report.italy.length} con centri`)
}
await writeFile(new URL("../data/snapshot.json", import.meta.url), JSON.stringify(out))
