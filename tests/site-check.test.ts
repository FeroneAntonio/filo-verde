import { test } from "node:test"
import assert from "node:assert/strict"
import { checkDomain, normalizeHostname } from "../lib/site-check.ts"

test("normalizza gli URL HTTP e HTTPS e accetta un dominio semplice", () => {
  assert.equal(normalizeHostname("  https://WWW.Farmacia-Esempio.IT.TEST/offerte?da=ricerca#top  "), "farmacia-esempio.it.test")
  assert.equal(normalizeHostname("http://www.pharmacie-exemple.fr.test/contatti"), "pharmacie-exemple.fr.test")
  assert.equal(normalizeHostname("Negozio-Esempio.TEST"), "negozio-esempio.test")
})

test("riconosce una farmacia simulata italiana e indica il registro ufficiale", () => {
  const result = checkDomain("https://www.farmacia-esempio.it.test/catalogo?pagina=1")
  assert.equal(result.status, "AUTORIZZATO_IT")
  assert.equal(result.entry.domain, "farmacia-esempio.it.test")
  assert.equal(result.entry.scope, "IT")
  assert.equal(result.entry.countryName, "Italia")
  assert.ok(result.entry.authorityName.trim())
  assert.match(new URL(result.entry.registryReferenceUrl).hostname, /(?:^|\.)salute\.gov\.it$/)
})

test("riconosce una farmacia simulata UE e indica l’autorità nazionale", () => {
  const result = checkDomain("pharmacie-exemple.fr.test")
  assert.equal(result.status, "AUTORIZZATO_UE")
  assert.equal(result.entry.domain, "pharmacie-exemple.fr.test")
  assert.equal(result.entry.scope, "UE")
  assert.equal(result.entry.countryName, "Francia")
  assert.ok(result.entry.authorityName.trim())
  assert.equal(new URL(result.entry.registryReferenceUrl).protocol, "https:")
  assert.ok(!new URL(result.entry.registryReferenceUrl).hostname.endsWith(".test"))
})

test("un dominio assente restituisce solo il dominio normalizzato", () => {
  assert.deepEqual(checkDomain("https://www.negozio-esempio.test/risultato?id=1"), {
    status: "NON_PRESENTE",
    domain: "negozio-esempio.test",
  })
  assert.deepEqual(checkDomain("https://example.org/catalogo"), {
    status: "NON_PRESENTE",
    domain: "example.org",
  })
  assert.deepEqual(checkDomain("farmacia-esempio.it.test.example.org"), {
    status: "NON_PRESENTE",
    domain: "farmacia-esempio.it.test.example.org",
  })
})

test("rifiuta autorità ambigue senza limitare la query", () => {
  assert.equal(normalizeHostname("https://@farmacia-esempio.it.test/"), null)
  assert.equal(normalizeHostname("https:////farmacia-esempio.it.test/"), null)
  assert.equal(normalizeHostname("https://farmacia-esempio.it.test/?q=nome@esempio.test"), "farmacia-esempio.it.test")
})

test("rifiuta input vuoti, malformati, protocolli estranei e credenziali", () => {
  for (const input of [
    "",
    "   ",
    "<script>",
    "farmacia esempio.test",
    "ftp://farmacia-esempio.it.test/",
    "https://utente:password@farmacia-esempio.it.test/",
    "utente:password@farmacia-esempio.it.test",
    "https://utente@farmacia-esempio.it.test/",
  ]) {
    assert.equal(normalizeHostname(input), null, input)
    assert.deepEqual(checkDomain(input), { status: "INPUT_NON_VALIDO" }, input)
  }
})
