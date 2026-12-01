"use client"

import { useState } from "react"
import { CircleCheck, CircleHelp, CircleMinus, ExternalLink, ScanSearch } from "lucide-react"
import { frenchRegistryUrl, type RegistryStatus } from "@/lib/pharmacy-registry"
import { absentDemoDomain, checkDomain, demoWhitelist, europeanRegistryUrl, italianRegistryUrl, normalizeHostname } from "@/lib/site-check"
import { Source } from "../ui"
import styles from "./site-checker.module.css"

const registries = {
  IT: { label: "Italia", name: "Ministero della Salute", href: italianRegistryUrl },
  FR: { label: "Francia", name: "Ordre national des pharmaciens (CNOP)", href: frenchRegistryUrl },
  UE: { label: "Altro Paese UE", name: "EMA · Elenco dei registri nazionali", href: europeanRegistryUrl },
} as const

type Country = keyof typeof registries
type Result = { domain: string; status: RegistryStatus; demo?: boolean; countryName?: string }

const outcomes = {
  PRESENTE: { title: "Dominio presente nel registro", demoTitle: "Esempio presente", tone: "ok", icon: CircleCheck },
  NON_PRESENTE: { title: "Dominio non trovato nel registro", demoTitle: "Esempio assente", tone: "warn", icon: CircleMinus },
  NON_DISPONIBILE: { title: "Verifica automatica non disponibile", demoTitle: "Esempio non verificabile", tone: "info", icon: CircleHelp },
} as const

const examples = [
  { domain: demoWhitelist[0].domain, label: "Esempio Italia" },
  { domain: demoWhitelist[1].domain, label: "Esempio UE" },
  { domain: absentDemoDomain, label: "Esempio assente" },
]

export default function SiteChecker() {
  const [country, setCountry] = useState<Country>("IT")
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
        : { domain, status: "PRESENTE", demo: true, countryName: match.entry.countryName })
      return
    }

    if (country !== "FR") {
      setResult({ domain, status: "NON_DISPONIBILE" })
      return
    }

    setBusy(true)
    try {
      const response = await fetch("/api/verifica-sito", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain }),
      })
      const data = await response.json() as { status?: string }
      const status = response.ok && (data.status === "PRESENTE" || data.status === "NON_PRESENTE")
        ? data.status : "NON_DISPONIBILE"
      setResult({ domain, status })
    } catch {
      setResult({ domain, status: "NON_DISPONIBILE" })
    } finally {
      setBusy(false)
    }
  }

  const registry = registries[country]
  const outcome = result && outcomes[result.status]
  const OutcomeIcon = outcome?.icon

  return (
    <div className="stack">
      <section className="card accent" aria-labelledby="titolo-registro-venditori">
        <h2 id="titolo-registro-venditori">Verifica un sito</h2>
        <p>Incolla l’indirizzo e scegli il Paese indicato dalla bandiera sul Logo Comune. La verifica automatica copre il registro francese.</p>
        <form className="stack" onSubmit={(event) => { event.preventDefault(); void check(address) }}>
          <label className="field" htmlFor="dominio">Indirizzo o dominio
            <input id="dominio" value={address} type="search" autoCapitalize="none" spellCheck={false}
              placeholder="https://…" disabled={busy} aria-invalid={invalid || undefined}
              onChange={(event) => { setAddress(event.target.value); setResult(undefined); setInvalid(false) }} />
          </label>
          <label className="field" htmlFor="paese-registro">Paese del Logo Comune
            <select id="paese-registro" value={country} disabled={busy}
              onChange={(event) => { setCountry(event.target.value as Country); setResult(undefined) }}>
              {Object.entries(registries).map(([code, { label }]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          {invalid && <p className="notice" role="alert">Inserisci un dominio o un indirizzo HTTP o HTTPS valido.</p>}
          <button type="submit" className="button primary" disabled={busy}>
            <ScanSearch aria-hidden="true" size={20} />Verifica sito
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
        {busy && <p className="notice">Consultazione del registro francese…</p>}
        {result && outcome && OutcomeIcon && <section className="result" data-tone={outcome.tone} aria-labelledby="titolo-esito-sito">
          <h2 className={styles.resultTitle} id="titolo-esito-sito"><OutcomeIcon aria-hidden="true" />
            {result.demo ? outcome.demoTitle : outcome.title}
          </h2>
          <p><strong>{result.domain}</strong>{result.countryName && " · " + result.countryName}</p>
          {result.demo ? <p>Esito simulato su un dominio fittizio.</p> : <>
            {result.status === "PRESENTE" && <p>Il dominio compare nell’elenco del CNOP. Il Logo Comune con bandiera francese deve aprire la scheda corrispondente.</p>}
            {result.status === "NON_PRESENTE" && <p>Il confronto esatto non ha trovato questo dominio nell’elenco francese consultato. Verifica la bandiera sul Logo Comune e la scheda del Paese corrispondente.</p>}
            {result.status === "NON_DISPONIBILE" && <p>{country === "FR"
              ? "Il registro francese non è consultabile in questo momento. Riprova tra poco."
              : country === "IT" ? "Per il registro italiano serve la consultazione manuale del portale del Ministero."
              : "Per gli altri Paesi UE serve la consultazione del registro indicato dalla bandiera sul Logo Comune."}</p>}
            <a className="link" href={registry.href} target="_blank" rel="noopener noreferrer">
              Fonte · {registry.name} <ExternalLink aria-hidden="true" size={16} />
            </a>
          </>}
        </section>}
      </div>

      <div className="sources">
        <ol className="plain-list">
          <li>Cerca il Logo Comune con la bandiera sulla pagina che vende medicinali.</li>
          <li>Controlla che il logo sia cliccabile e porti alla scheda sul registro ufficiale di quel Paese.</li>
          <li>Confronta il dominio della scheda con quello che stai visitando.</li>
        </ol>
        <p>In Italia si vendono online solo medicinali senza obbligo di prescrizione. Gli integratori alimentari seguono regole diverse.</p>
        <Source id="ministry" /><Source id="emaRetailers" /><Source id="logo" />
      </div>
    </div>
  )
}
