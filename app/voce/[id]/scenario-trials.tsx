"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, FlaskConical } from "lucide-react"
import type { CatalogTrial } from "@/lib/catalog-types"
import { cityCoordinates, rankByDistance } from "@/lib/geo"
import { cityName, locationStatus, phaseInfo, type Centre, type Study, type TrialReport } from "@/lib/trials"
import { useProfileLocation } from "@/app/providers"
import { Source } from "@/app/ui"
import styles from "./page.module.css"

type TrialState = { state: "loading" } | { state: "error" } | { state: "ready"; report: TrialReport }

const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" })
const mapSource = "https://trialmap.ema.europa.eu/"
const recruiting = (centre: Centre) => centre.status === "RECRUITING" || (!centre.status && centre.recruiting)
const facilityName = (text: string) => text.replace(/\s*\/ID#.*$/u, "")

export function useTrialReport(id?: string) {
  const [result, setResult] = useState<TrialState>({ state: "loading" })
  useEffect(() => {
    if (!id) return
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
  const { origin } = useProfileLocation()
  const ranked = rankByDistance(sites, origin, (site) => european ? undefined : cityCoordinates(site.city))
  return <ul className={styles.scenarioList}>
    {ranked.map(({ item: site, km }, index) => {
      return (
        <li key={index}>
          <strong>{facilityName(site.facility) || site.city}</strong>
          <span>
            {site.facility && `${site.city} · `}
            {european && `${site.country} · `}
            {locationStatus(site.status, site.recruiting)}{km !== undefined && ` · circa ${km} km`}
          </span>
        </li>
      )
    })}
  </ul>
}

export function CatalogStudySites({ cities, centres }: {
  cities: CatalogTrial["italy_cities"]
  centres: CatalogTrial["italian_institutional_centres"]
}) {
  const { origin } = useProfileLocation()
  const byCity = rankByDistance(cities, origin, (entry) => cityCoordinates(entry.city))
  const byCentre = rankByDistance(centres, origin, (entry) => cityCoordinates(entry.city))
  return <>
    <ul className="fine" aria-label="Stati riportati per città">
      {byCity.map(({ item: { city, reported_statuses: statuses }, km }) => (
        <li key={city}><strong>{cityName(city)}</strong> · {statuses.length ? statuses.map((status) => locationStatus(status)).join(", ") : locationStatus(null)}{km !== undefined && ` · circa ${km} km`}</li>
      ))}
      {!cities.length && <li>Sede italiana · {locationStatus(null)}</li>}
    </ul>
    {centres.length > 0 && <details>
      <summary>Nomi e stato delle singole sedi</summary>
      <ul className="fine">
        {byCentre.map(({ item: { name, city, status }, km }, index) => (
          <li key={index}><strong>{cityName(city)}</strong> · {facilityName(name)} · {locationStatus(status)}{km !== undefined && ` · circa ${km} km`}</li>
        ))}
      </ul>
    </details>}
  </>
}

function TechnicalStudy({ study }: { study: Study }) {
  const phase = phases(study)
  return <li className="card">
    <h3><a href={`https://clinicaltrials.gov/study/${encodeURIComponent(study.id)}`} target="_blank" rel="noopener noreferrer">{study.id}</a></h3>
    <p>{phase || "Fase non indicata"} · Stato dello studio {locationStatus(study.overallStatus)}</p>
    {study.centres.length > 0 && <><h4>Sedi in Italia</h4><SiteList sites={study.centres} /></>}
    {study.europeanCentres?.length ? (
      <details>
        <summary>Sedi in altri Paesi UE</summary>
        <SiteList sites={study.europeanCentres} european />
      </details>
    ) : <p className="fine">Altre sedi UE non riportate nei dati mostrati.</p>}
  </li>
}

export function trialCentres(studies: Study[]) {
  const centres = new Map<string, { id: string; name: string; city: string; label: string; href: string }>()
  for (const study of studies) {
    for (const site of study.centres.filter(recruiting)) {
      const name = facilityName(site.facility) || `Sede di studio · ${site.city}`
      const key = JSON.stringify([site.city, name])
      if (centres.has(key)) continue
      centres.set(key, { id: `${study.id}-${centres.size + 1}`, name, city: site.city, label: "In reclutamento", href: "#scenario-studi" })
    }
  }
  return [...centres.values()]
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

export default function ScenarioTrials({ result, technical, sla }: {
  result: TrialState; technical: boolean; sla: boolean
}) {
  const studies = result.state === "ready" ? [...result.report.italy, ...(result.report.europeanStudies ?? [])] : []
  return <section className="stack" id="scenario-studi" aria-labelledby="titolo-scenario-studi">
    <h2 id="titolo-scenario-studi"><FlaskConical aria-hidden="true" size={23} />Ricerca clinica</h2>
    {result.state === "loading" && <p role="status">Sto consultando il registro pubblico degli studi…</p>}
    {result.state === "error" && (
      <p className="notice" role="status">Il registro non è raggiungibile e l’istantanea non è disponibile. Puoi aprire i registri ufficiali qui sotto.</p>
    )}
    {result.state === "ready" && (
      <>
        <p className="fine">
          {result.report.live ? "Consultazione del registro del " : "Istantanea salvata il "}
          <time dateTime={result.report.fetchedAt}>{dateFormat.format(new Date(result.report.fetchedAt))}</time>
        </p>
        {!sla && <RegisteredStudyStatuses report={result.report} />}
        {technical && (studies.length ? (
          <section className="stack" aria-labelledby="scenario-identificativi">
            <h3 id="scenario-identificativi">Identificativi, fasi e sedi</h3>
            <ul className="studies">
              {studies.slice(0, 3).map((study) => <TechnicalStudy key={study.id} study={study} />)}
            </ul>
            {studies.length > 3 && (
              <details>
                <summary>Mostra gli altri {studies.length - 3} studi in questo riepilogo</summary>
                <ul className="studies">
                  {studies.slice(3).map((study) => <TechnicalStudy key={study.id} study={study} />)}
                </ul>
              </details>
            )}
          </section>
        ) : <p>Nessun record con sedi italiane o europee restituito dal registro per questa ricerca.</p>)}
      </>
    )}
    <div className="sources">
      <Source id="ctgov" />
      <a className="link" href={mapSource} target="_blank" rel="noopener noreferrer">Mappa europea degli studi (CTIS) <ArrowUpRight aria-hidden="true" size={16} /></a>
    </div>
  </section>
}
