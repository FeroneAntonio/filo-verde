import assert from "node:assert/strict"
import { test } from "node:test"
import { frenchRegistryDomains } from "../lib/pharmacy-registry.ts"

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
