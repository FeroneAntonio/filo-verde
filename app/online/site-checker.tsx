"use client"

import { useState } from "react"
import { CircleCheck, CircleHelp, CircleMinus, ExternalLink, ScanSearch } from "lucide-react"
import { frenchRegistryUrl, type RegistryCountry, type RegistryResult } from "@/lib/pharmacy-registry"
import { absentDemoDomain, checkDomain, demoWhitelist, europeanRegistryUrl, italianRegistryUrl, normalizeHostname } from "@/lib/site-check"
import { Source } from "../ui"
import styles from "./site-checker.module.css"

const registries = {
  IT: { label: "Italia", name: "Ministero della Salute", href: italianRegistryUrl },
  FR: { label: "Francia", name: "Ordre national des pharmaciens (CNOP)", href: frenchRegistryUrl },
  UE: { label: "Altro Paese UE", name: "EMA · Elenco dei registri nazionali", href: europeanRegistryUrl },
} as const

type Result = RegistryResult & { domain: string; demo?: boolean; countryName?: string; scope?: "IT" | "UE" }
const dateFormatter = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" })

const outcomes = {
  PRESENTE: { title: "Dominio presente nel registro", demoTitle: "Esempio presente", tone: "ok", icon: CircleCheck },
  NON_PRESENTE: { title: "Dominio non trovato nel registro", demoTitle: "Esempio assente", tone: "warn", icon: CircleMinus },
  NON_DISPONIBILE: { title: "Verifica automatica non disponibile", demoTitle: "Esempio non verificabile", tone: "info", icon: CircleHelp },
  IN_AGGIORNAMENTO: { title: "Voce del registro in aggiornamento", demoTitle: "Esempio in aggiornamento", tone: "warn", icon: CircleMinus },
} as const

const examples = [
  { domain: demoWhitelist[0].domain, label: "Esempio Italia" },
  { domain: demoWhitelist[1].domain, label: "Esempio UE" },
  { domain: absentDemoDomain, label: "Esempio assente" },
]

export default function SiteChecker() {
  const [country, setCountry] = useState<RegistryCountry>("IT")
  const [address, setAddress] = useState("")
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>()

  async function check(input: string) {
    if (busy) return
    const domain = normalizeHostname(input)
    setInvalid(!domain)
    setResult(undefined)
    if (!domain) return

    if (domain.endsWith(".test")) {
      const match = checkDomain(domain)
      if (match.status === "INPUT_NON_VALIDO") return
      setResult(match.status === "NON_PRESENTE"
        ? { domain, status: "NON_PRESENTE", demo: true }
        : { domain, status: "PRESENTE", demo: true, countryName: match.entry.countryName, scope: match.entry.scope })
      return
    }

    setBusy(true)
    try {
      const response = await fetch("/api/verifica-sito", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, country }),
      })
      const data = await response.json() as RegistryResult
      const status = response.ok && Object.hasOwn(outcomes, data.status)
        ? data.status : "NON_DISPONIBILE"
      setResult({ domain, status, checkedAt: data.checkedAt, countryName: registries[country].label, scope: country === "IT" ? "IT" : "UE" })
    } catch {
      setResult({ domain, status: "NON_DISPONIBILE" })
    } finally {
      setBusy(false)
    }
  }

  const registry = registries[country]
  const outcome = result && outcomes[result.status]
  const OutcomeIcon = outcome?.icon
  const europeanMatch = result?.status === "PRESENTE" && result.scope === "UE"

  return (
    <div className="stack">
      <section className="card accent" aria-labelledby="titolo-registro-venditori">
        <h2 id="titolo-registro-venditori">Verifica un sito</h2>
        <p>Incolla il link della farmacia e scegli il Paese indicato dalla bandiera sul Logo Comune.</p>
        <form className="stack" onSubmit={(event) => { event.preventDefault(); void check(address) }}>
          <div className={styles.fields}>
            <label className="field" htmlFor="dominio">Indirizzo o dominio
              <input id="dominio" value={address} type="search" autoCapitalize="none" spellCheck={false}
                placeholder="Incolla un link o scrivi un dominio" disabled={busy} aria-invalid={invalid || undefined}
                onChange={(event) => { setAddress(event.target.value); setResult(undefined); setInvalid(false) }} />
            </label>
            <label className="field" htmlFor="paese-registro">Paese del Logo Comune
              <select id="paese-registro" value={country} disabled={busy}
                onChange={(event) => { setCountry(event.target.value as RegistryCountry); setResult(undefined) }}>
                {Object.entries(registries).map(([code, { label }]) => <option key={code} value={code}>{label}</option>)}
              </select>
            </label>
          </div>
          {invalid && <p className="notice" role="alert">Inserisci un dominio o un indirizzo HTTP o HTTPS valido.</p>}
          <button type="submit" className="button primary" disabled={busy}>
            <ScanSearch aria-hidden="true" size={20} />{busy ? "Ricerca in corso…" : "Verifica sito"}
          </button>
        </form>
        <details>
          <summary>Prova con indirizzi dimostrativi</summary>
          <p className="fine">Gli esempi .test confrontano un elenco fittizio.</p>
          <div className="actions">
            {examples.map(({ domain, label }) => (
              <button type="button" className="button" key={domain} disabled={busy}
                onClick={() => { setAddress(domain); void check(domain) }}>{label}</button>
            ))}
          </div>
        </details>
      </section>

      <div className={styles.resultStatus} role="status" aria-atomic="true">
        {busy && <p className="notice">Ricerca in corso…</p>}
        {result && outcome && OutcomeIcon && <section className="result" data-tone={europeanMatch ? "info" : outcome.tone} aria-labelledby="titolo-esito-sito">
          <h2 className={styles.resultTitle} id="titolo-esito-sito"><OutcomeIcon aria-hidden="true" />
            {result.demo ? outcome.demoTitle : outcome.title}
          </h2>
          <p><strong>{result.domain}</strong>{europeanMatch && " · Registro UE"}{result.countryName && " · " + result.countryName}</p>
          {result.demo ? <p>Esito simulato su un dominio fittizio.</p> : <>
            {result.status === "PRESENTE" && <p>Il dominio coincide con una voce del registro consultato. Controlla che il Logo Comune del sito apra la scheda corrispondente.</p>}
            {result.status === "NON_PRESENTE" && <p>Il dominio non compare nell’elenco consultato. Verifica il Paese del Logo Comune e l’indirizzo riportato sulla sua scheda.</p>}
            {result.status === "IN_AGGIORNAMENTO" && <p>Il Ministero segnala che i dati di questa voce sono in aggiornamento.</p>}
            {result.status === "NON_DISPONIBILE" && <p>{country === "FR"
              ? "Il registro francese non è consultabile in questo momento. Riprova tra poco."
              : country === "IT" ? "L’elenco italiano disponibile non consente di concludere la verifica di questo dominio."
              : "Per questo Paese consulta il registro nazionale indicato dal Logo Comune."}</p>}
            {result.checkedAt && <p className="fine">Istantanea del Ministero del <time dateTime={result.checkedAt}>{dateFormatter.format(new Date(result.checkedAt))}</time></p>}
            <a className="link" href={registry.href} target="_blank" rel="noopener noreferrer">
              Fonte · {registry.name} <ExternalLink aria-hidden="true" size={16} />
            </a>
          </>}
        </section>}
      </div>

      <details className="card">
        <summary>Come controllare il Logo Comune</summary>
        <ol className="plain-list">
          <li>Cerca il Logo Comune con la bandiera sulla pagina che vende medicinali.</li>
          <li>Controlla che il logo sia cliccabile e porti alla scheda sul registro ufficiale di quel Paese.</li>
          <li>Confronta il dominio della scheda con quello che stai visitando.</li>
        </ol>
        <p>In Italia si vendono online solo medicinali senza obbligo di prescrizione. Gli integratori alimentari seguono regole diverse.</p>
        <div className="sources"><Source id="logo" /><Source id="emaRetailers" /></div>
      </details>
    </div>
  )
}
