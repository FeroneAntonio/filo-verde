"use client"

import { useState } from "react"
import { BadgeCheck, ExternalLink, Info, ScanSearch } from "lucide-react"
import { frenchRegistryUrl } from "@/lib/pharmacy-registry"
import { europeanRegistryUrl, italianRegistryUrl, normalizeHostname } from "@/lib/site-check"
import { Source } from "../ui"

type Country = "IT" | "FR" | "UE"
type FrenchResult = "PRESENTE" | "NON_PRESENTE" | "NON_DISPONIBILE"

function italianRegistrySearch(domain: string) {
  return `${italianRegistryUrl}?${new URLSearchParams({ TODO: "Cerca", web_add: domain })}`
}

export default function SiteChecker() {
  const [country, setCountry] = useState<Country>("IT")
  const [address, setAddress] = useState("")
  const [domain, setDomain] = useState<string>()
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<FrenchResult>()

  async function check() {
    const value = normalizeHostname(address)
    setInvalid(!value)
    setDomain(value ?? undefined)
    setResult(undefined)
    if (!value) return
    if (country === "IT") {
      window.open(italianRegistrySearch(value), "_blank", "noopener,noreferrer")
      return
    }
    if (country !== "FR") return
    setBusy(true)
    try {
      const response = await fetch("/api/verifica-sito", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain: value }),
      })
      const data = await response.json() as { status: FrenchResult }
      setResult(response.ok ? data.status : "NON_DISPONIBILE")
    } catch {
      setResult("NON_DISPONIBILE")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <section className="card accent" aria-labelledby="titolo-registro-venditori">
        <h2 id="titolo-registro-venditori">Verifica un sito nel registro ufficiale</h2>
        <p>Incolla l’indirizzo e scegli il Paese indicato dalla bandiera sul Logo Comune.</p>
        <form className="stack" onSubmit={(event) => { event.preventDefault(); void check() }}>
          <label className="field" htmlFor="dominio">Indirizzo o dominio
            <input id="dominio" value={address} type="search" autoCapitalize="none" spellCheck={false}
              placeholder="https://…" disabled={busy} aria-invalid={invalid || undefined}
              onChange={(event) => { setAddress(event.target.value); setDomain(undefined); setInvalid(false) }} />
          </label>
          <label className="field" htmlFor="paese-registro">Paese del Logo Comune
            <select id="paese-registro" value={country} disabled={busy}
              onChange={(event) => { setCountry(event.target.value as Country); setDomain(undefined); setResult(undefined) }}>
              <option value="IT">Italia</option>
              <option value="FR">Francia</option>
              <option value="UE">Altro Paese UE</option>
            </select>
          </label>
          {invalid && <p className="notice" role="alert">Inserisci un dominio o un indirizzo HTTP o HTTPS valido.</p>}
          <button type="submit" className="button primary" disabled={busy}>
            <ScanSearch aria-hidden="true" size={20} />{busy ? "Verifica in corso…" : "Verifica sito"}
          </button>
        </form>
      </section>

      {domain && <section className="result" data-tone={result === "PRESENTE" ? "ok" : "info"} aria-live="polite">
        <h2>{result === "PRESENTE" ? <BadgeCheck aria-hidden="true" /> : <Info aria-hidden="true" />}
          {country === "IT" ? "Verifica nel registro italiano" : country === "UE" ? "Consulta il registro nazionale" :
            result === "PRESENTE" ? "Dominio presente nel registro francese" :
            result === "NON_PRESENTE" ? "Dominio non trovato nel registro francese" :
            result === "NON_DISPONIBILE" ? "Registro francese non disponibile" : "Consultazione del registro francese"}</h2>
        <p><strong>{domain}</strong></p>
        {country === "IT" && <>
          <p>Il risultato si apre in una nuova scheda sul sito del Ministero della Salute.</p>
          <a className="link" href={italianRegistrySearch(domain)} target="_blank" rel="noopener noreferrer">
            Apri la ricerca del Ministero <ExternalLink aria-hidden="true" size={16} />
          </a>
        </>}
        {country === "FR" && <a className="link" href={frenchRegistryUrl + "?site=" + encodeURIComponent(domain)}
          target="_blank" rel="noopener noreferrer">Apri la ricerca del CNOP <ExternalLink aria-hidden="true" size={16} /></a>}
        {country === "UE" && <>
          <p>Apri l’elenco EMA, scegli il Paese della bandiera e cerca il dominio nel suo registro.</p>
          <a className="link" href={europeanRegistryUrl} target="_blank" rel="noopener noreferrer">Apri i registri nazionali UE <ExternalLink aria-hidden="true" size={16} /></a>
        </>}
        {result === "NON_PRESENTE" && <p>L’esito riguarda il registro francese. Per un’altra bandiera consulta il registro del Paese corrispondente.</p>}
      </section>}

      <div className="sources">
        <p>Il Logo Comune deve condurre alla scheda nel registro del Paese indicato. Confronta il dominio con quello della scheda. In Italia si vendono online solo medicinali senza obbligo di prescrizione.</p>
        <Source id="ministry" /><Source id="emaRetailers" /><Source id="logo" />
      </div>
    </div>
  )
}
