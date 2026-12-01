// Istantanea degli studi per principio attivo. I criteri sono definiti in lib/ingredient-trials.ts.
import { rename, writeFile } from "node:fs/promises"
import { fetchIngredientStudies, ingredientNames, type IngredientTrialSnapshot } from "../lib/ingredient-trials.ts"

const entries = await Promise.all(ingredientNames.map(async (name) => {
  const studies = await fetchIngredientStudies(name)
  console.log(`${name}: ${studies.length} studi con sedi UE`)
  return [name, studies] as const
}))
const snapshot: IngredientTrialSnapshot = { fetchedAt: new Date().toISOString(), byName: Object.fromEntries(entries) }
const temporary = new URL(`../data/ingredient-trials.${process.pid}.tmp`, import.meta.url)
const destination = new URL("../data/ingredient-trials.json", import.meta.url)
await writeFile(temporary, JSON.stringify(snapshot) + "\n")
await rename(temporary, destination)
