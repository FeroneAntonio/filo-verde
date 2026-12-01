"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, FlaskConical, MapPin } from "lucide-react"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import type { SearchScenario } from "@/lib/search-orchestrator"
import { europeCountries, locationStatus, phaseInfo, type Centre, type Study, type TrialReport } from "@/lib/trials"
import { Source } from "@/app/ui"
import styles from "./page.module.css"

type TrialState = { state: "loading" } | { state: "error" } | { state: "ready"; report: TrialReport }

const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" })
const phaseSource = "https://www.fda.gov/patients/drug-development-process/step-3-clinical-research"
const mapSource = "https://trialmap.ema.europa.eu/"
const recruiting = (centre: Centre) => centre.status === "RECRUITING" || (!centre.status && centre.recruiting)
const facilityName = (text: string) => text.replace(/\s*\/ID#.*$/u, "")

function useTrialReport(id: string) {
  const [result, setResult] = useState<TrialState>({ state: "loading" })
  useEffect(() => {
    const controller = new AbortController()
    void fetch("/api/studi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Registro non raggiungibile")
      const report = await response.json() as TrialReport
      if (!controller.signal.aborted) setResult({ state: "ready", report })
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ state: "error" })
    })
    return () => controller.abort()
  }, [id])
  return result
}

function phases(study: Study) {
  return [...new Set(study.phases.flatMap((phase) =>
    phase !== "NA" && Object.hasOwn(phaseInfo, phase) ? [phaseInfo[phase].label] : []
  ))].join(" · ")
}

function SiteList({ sites, european = false }: { sites: Centre[]; european?: boolean }) {
  return <ul className={styles.scenarioList}>
    {sites.map((site, index) => {
      return (
        <li key={index}>
          <strong>{facilityName(site.facility) || site.city}</strong>
          <span>
            {site.facility && `${site.city} · `}
            {european && `${site.country} · `}
            {locationStatus(site.status, site.recruiting)}
          </span>
        </li>
      )
    })}
  </ul>
}

function TechnicalStudy({ study }: { study: Study }) {
  const phase = phases(study)
  return <li className="card">
    <h3><a href={`https://clinicaltrials.gov/study/${encodeURIComponent(study.id)}`} target="_blank" rel="noopener noreferrer">{study.id}</a></h3>
    <p>{phase || "Fase non indicata"} · Stato dello studio {locationStatus(study.overallStatus)}</p>
    <h4>Sedi in Italia</h4>
    <SiteList sites={study.centres} />
    {study.europeanCentres?.length ? (
      <details>
        <summary>Altre sedi UE dello stesso studio</summary>
        <SiteList sites={study.europeanCentres} european />
      </details>
    ) : <p className="fine">Altre sedi UE non riportate nei dati mostrati.</p>}
  </li>
}

function NearbyTrialSites({ studies, origin, city, researchOnly }: {
  studies: Study[]; origin?: [number, number]; city?: string; researchOnly: boolean
}) {
  const names = new Map<string, Centre>()
  for (const study of studies) {
    for (const site of study.centres.filter(recruiting)) {
      names.set(JSON.stringify([site.city, facilityName(site.facility)]), site)
    }
  }
  const sites = [...names.values()].map((site) => {
    const point = cityCoordinates(site.city)
    return { ...site, km: origin && point ? distanceKm(origin, point) : undefined }
  }).sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || a.city.localeCompare(b.city, "it") || a.facility.localeCompare(b.facility, "it"))
  if (!sites.length) {
    return <p>Nei dati mostrati non risultano sedi italiane indicate come in reclutamento. {researchOnly
      ? "Il tuo centro di riferimento può aiutarti a orientarti tra gli studi."
      : "Il registro aggiorna separatamente lo stato di ogni sede."}</p>
  }

  return <section className="status-centers" aria-labelledby="scenario-sedi">
    <h3 id="scenario-sedi"><MapPin aria-hidden="true" size={20} />Sedi italiane in reclutamento{city ? ` · da ${city}` : ""}</h3>
    <ul className={styles.scenarioList}>
      {sites.slice(0, 6).map((site) => (
        <li key={JSON.stringify([site.facility, site.city])}>
          <strong>{facilityName(site.facility) || site.city}</strong>
          <span>{site.facility && `${site.city} · `}In reclutamento
            {site.km !== undefined && ` · circa ${site.km} km`}</span>
        </li>
      ))}
    </ul>
    {sites.length > 6 && <p className="fine">Mostriamo 6 di {sites.length} sedi trovate nel riepilogo. Consulta il registro per l’elenco aggiornato.</p>}
    {origin && <p className="fine">Distanze indicative in linea d’aria dal centro del comune di domicilio.</p>}
    <p className="fine">Lo stato può cambiare. Il centro valuta la partecipazione insieme al medico.</p>
  </section>
}

function RegisteredStudyStatuses({ report }: { report: TrialReport }) {
  const counts = new Map<string, number>()
  for (const study of report.italy) {
    const status = locationStatus(study.overallStatus)
    counts.set(status, (counts.get(status) ?? 0) + 1)
  }

  return <>
    <p>{report.italyTotal} {report.italyTotal === 1 ? "studio registrato" : "studi registrati"} con sedi in Italia in questa consultazione.</p>
    {counts.size > 0 && <dl className={styles.countryCounts} aria-label="Stato degli studi nel riepilogo">
      {[...counts].map(([status, count]) => <div key={status}><dt>{status}</dt><dd>{count}</dd></div>)}
    </dl>}
  </>
}

function CountryComparison({ report }: { report: TrialReport }) {
  return <section className="status-case" aria-labelledby="scenario-paesi">
    <h3 id="scenario-paesi">Studi in reclutamento per Paese</h3>
    <dl className={styles.countryCounts}>
      <div><dt>Italia</dt><dd>{report.italyTotal}</dd></div>
      {europeCountries.map(({ country, italian }) => (
        <div key={country}>
          <dt>{italian}</dt>
          <dd>{report.europe.find((item) => item.country === country)?.total ?? "Dato non disponibile"}</dd>
        </div>
      ))}
    </dl>
    <p className="fine">I conteggi usano lo stato complessivo degli studi. Uno studio può comparire in più Paesi e le singole sedi possono avere stati diversi.</p>
  </section>
}

export default function ScenarioTrials({ scenario, technical, origin, city }: {
  scenario: SearchScenario; technical: boolean; origin?: [number, number]; city?: string
}) {
  const result = useTrialReport(scenario.id)
  const sla = scenario.key === "sla"

  return <section className="stack" aria-labelledby="scenario-studi">
    <h2 id="scenario-studi"><FlaskConical aria-hidden="true" size={23} />Ricerca clinica</h2>
    {sla && !technical && (
      <div className="card">
        <h3>Come si leggono le fasi 2 e 3</h3>
        <ul className="plain-list">
          <li><strong>Fase 2.</strong> Studia i primi risultati e gli effetti indesiderati. Può durare da alcuni mesi a due anni.</li>
          <li><strong>Fase 3.</strong> Verifica risultati e sicurezza su gruppi più ampi. Può durare da uno a quattro anni.</li>
        </ul>
        <p className="fine">Sono durate indicative della ricerca clinica, senza una scadenza per gli studi sulla SLA. <a href={phaseSource} target="_blank" rel="noopener noreferrer">Fonte FDA</a></p>
      </div>
    )}
    {result.state === "loading" && <p role="status">Sto consultando il registro pubblico degli studi…</p>}
    {result.state === "error" && (
      <p className="notice" role="status">Il registro non è raggiungibile e i dati salvati non sono disponibili. Puoi aprire i registri ufficiali qui sotto.</p>
    )}
    {result.state === "ready" && (
      <>
        <p className="fine">
          {result.report.live ? "Consultazione del registro del " : "Istantanea salvata il "}
          <time dateTime={result.report.fetchedAt}>{dateFormat.format(new Date(result.report.fetchedAt))}</time>
        </p>
        {sla && <CountryComparison report={result.report} />}
        {technical ? (
          result.report.italy.length ? (
            <section className="stack" aria-labelledby="scenario-identificativi">
              <h3 id="scenario-identificativi">Identificativi, fasi e sedi</h3>
              <ul className="studies">
                {result.report.italy.slice(0, 3).map((study) => <TechnicalStudy key={study.id} study={study} />)}
              </ul>
              {result.report.italy.length > 3 && (
                <details>
                  <summary>Mostra gli altri {result.report.italy.length - 3} studi in questo riepilogo</summary>
                  <ul className="studies">
                    {result.report.italy.slice(3).map((study) => <TechnicalStudy key={study.id} study={study} />)}
                  </ul>
                </details>
              )}
            </section>
          ) : <p>Nessun record con sedi italiane restituito dal registro per questa ricerca.</p>
        ) : (
          <>
            {!sla && <RegisteredStudyStatuses report={result.report} />}
            <NearbyTrialSites studies={result.report.italy} origin={origin} city={city} researchOnly={!sla} />
          </>
        )}
      </>
    )}
    <div className="sources">
      <Source id="ctgov" />
      <a className="link" href={mapSource} target="_blank" rel="noopener noreferrer">Mappa europea degli studi (CTIS) <ArrowUpRight aria-hidden="true" size={16} /></a>
    </div>
  </section>
}
