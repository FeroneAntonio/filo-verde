"use client"

import { useState } from "react"
import { BadgeCheck, ExternalLink, Info, ScanSearch } from "lucide-react"
import { absentDemoDomain, checkDomain, demoWhitelist, type DomainResult } from "@/lib/site-check"
import { sources } from "@/lib/sources"
import { Source } from "../ui"
import { Combobox, type Suggestion } from "../combobox"

const [italianDemo, europeanDemo] = demoWhitelist
const examples = [
  { domain: italianDemo.domain, label: "Esempio Italia" },
  { domain: europeanDemo.domain, label: "Esempio UE · Francia" },
  { domain: absentDemoDomain, label: "Esempio assente" },
]

function LogoSteps() {
  return (
    <ol className="info-cards three" aria-label="Tre passaggi per verificare il Logo Comune">
      <li><h3>1. Cerca il logo</h3><p>Trova il Logo Comune sulla pagina che vende medicinali e guarda la bandiera.</p></li>
      <li><h3>2. Clicca sul logo</h3><p>Il link deve aprire la scheda del venditore nel registro del Paese indicato dalla bandiera.</p></li>
      <li><h3>3. Confronta il dominio</h3><p>Verifica che il dominio del sito coincida con quello riportato nella scheda ufficiale.</p></li>
    </ol>
  )
}

function SiteResult({ result }: { result: Exclude<DomainResult, { status: "INPUT_NON_VALIDO" }> }) {
  if (result.status === "NON_PRESENTE") {
    return (
      <section className="result" data-tone="info">
        <h2><Info aria-hidden="true" size={24} />Questo indirizzo non risulta negli elenchi simulati</h2>
        <p>Per un sito reale, controlla il Logo Comune e l’indirizzo nel registro ufficiale.</p>
        <LogoSteps />
        <p>In caso di dubbi, chiedi a un farmacista o al medico. Per segnalazioni sulla vendita online, consulta le indicazioni di AIFA.</p>
        <div className="sources"><p className="sources-title">Fonti dei dati</p><Source id="ministry" /><Source id="emaRetailers" /><Source id="reportOnlineMedicines" /></div>
      </section>
    )
  }

  const isItalian = result.status === "AUTORIZZATO_IT"
  const { entry } = result
  return (
    <section className="result" data-tone={isItalian ? "ok" : "info"}>
      <p className={isItalian ? "progress-pill registry-badge" : "phase registry-badge"}>
        {isItalian ? "Italia" : `UE · ${entry.countryName}`}
      </p>
      <h2><BadgeCheck aria-hidden="true" size={25} />Presente nell’elenco simulato</h2>
      <p><strong>Autorità di riferimento</strong> · {entry.authorityName}</p>
      {isItalian ? <>
        <p>Su un sito reale, il Logo Comune con la bandiera italiana deve essere cliccabile e aprire la scheda del venditore nel registro del Ministero della Salute.</p>
        <p>In Italia si possono acquistare online solo medicinali senza obbligo di prescrizione, SOP e OTC.</p>
      </> : <>
        <p>Su un sito reale, il Logo Comune Europeo deve mostrare la bandiera dello Stato membro di registrazione ed essere cliccabile verso il registro nazionale competente.</p>
        <p>Per le spedizioni verso l’Italia valgono le regole italiane. La vendita a distanza al pubblico è consentita solo per i medicinali senza obbligo di prescrizione, SOP e OTC.</p>
      </>}
      <p><a className="link" href={entry.registryReferenceUrl} target="_blank" rel="noopener noreferrer">
        {isItalian ? "Registro italiano del Ministero della Salute" : "Registri nazionali sul portale EMA"}
        <ExternalLink aria-hidden="true" size={16} />
      </a></p>
    </section>
  )
}

// Suggerimenti dagli indirizzi dell'elenco simulato: restano nel browser, nessuna richiesta.
const demoSuggestions: Suggestion[] = [
  ...demoWhitelist.map((entry) => ({ id: entry.domain, label: entry.domain, detail: `Elenco simulato · ${entry.countryName}` })),
  { id: absentDemoDomain, label: absentDemoDomain, detail: "Esempio non presente negli elenchi" },
]
async function suggestDomains(term: string) {
  const value = term.toLowerCase().replace(/^https?:\/\//u, "").replace(/^www\./u, "")
  return demoSuggestions.filter((item) => item.label.includes(value))
}

export default function SiteChecker() {
  const [domain, setDomain] = useState("")
  const [result, setResult] = useState<DomainResult | null>(null)
  const invalid = result?.status === "INPUT_NON_VALIDO"

  return (
    <div className="stack">
      <section className="card accent" aria-labelledby="titolo-registro-venditori">
        <h2 id="titolo-registro-venditori">Verifica un sito reale nel registro ufficiale</h2>
        <p>Usa il registro del Paese indicato dalla bandiera sul Logo Comune. Cerca l’indirizzo web e confrontalo con quello riportato nella scheda del venditore.</p>
        <div className="row wrap">
          <a className="button primary" href={sources.ministry.href} target="_blank" rel="noopener noreferrer">
            Registro italiano <ExternalLink aria-hidden="true" size={16} />
          </a>
          <a className="button" href={sources.emaRetailers.href} target="_blank" rel="noopener noreferrer">
            Registri nazionali UE <ExternalLink aria-hidden="true" size={16} />
          </a>
        </div>
      </section>
      <section className="card" aria-labelledby="titolo-demo-siti">
        <h2 id="titolo-demo-siti">Prova con indirizzi fittizi</h2>
        <p id="nota-demo-siti">Il dataset è dimostrativo. Gli esempi usano il suffisso riservato .test e gli esiti riguardano solo gli elenchi simulati.</p>
        <form className="stack" onSubmit={(event) => { event.preventDefault(); setResult(checkDomain(domain)) }}>
          <label className="field" htmlFor="dominio">Indirizzo o dominio</label>
          <Combobox id="dominio" value={domain} autoCapitalize="none" spellCheck={false} placeholder={italianDemo.domain}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "nota-demo-siti errore-dominio" : "nota-demo-siti"}
            suggest={suggestDomains} onValueChange={(value) => { setDomain(value); setResult(null) }}
            onPick={(item) => { setDomain(item.label); setResult(checkDomain(item.label)) }} />
          {invalid && <p id="errore-dominio" className="notice" role="alert">Inserisci un dominio o un indirizzo HTTP o HTTPS valido.</p>}
          <div className="row wrap">
            <button type="submit" className="button primary"><ScanSearch aria-hidden="true" size={20} />Verifica nella demo</button>
            {examples.map((example) => <button key={example.domain} type="button" className="chip"
              onClick={() => { setDomain(example.domain); setResult(checkDomain(example.domain)) }}>{example.label}</button>)}
          </div>
        </form>
        <div aria-live="polite">{result && result.status !== "INPUT_NON_VALIDO" && <SiteResult result={result} />}</div>
      </section>
      <div className="sources"><p className="sources-title">Fonti dei dati</p><Source id="logo" /><Source id="falsifiedMedicinesDirective" /><Source id="dlgs17" /></div>
    </div>
  )
}
