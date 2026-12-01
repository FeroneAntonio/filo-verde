"use client"

import Link from "next/link"
import { useEffect, useState, type CSSProperties } from "react"
import {
  Building2, CalendarPlus, Check, Clock, ExternalLink, FileText, Globe2, Hourglass, Landmark,
  LoaderCircle, MapPin, Microscope, Route, Luggage,
} from "lucide-react"
import { cityInRegion, regions, type Region } from "@/lib/conditions"
import type { CatalogSheet, CatalogSource, ServicePath } from "@/lib/catalog-types"
import { cityCoordinates, rankByDistance } from "@/lib/geo"
import { reminderKinds, travelDocuments } from "@/lib/content"
import { buildIcs, isValidDate } from "@/lib/calendar"
import { europeCountries, locationStatus, phaseInfo, topPhase, type Study, type TrialReport } from "@/lib/trials"
import { Ask, SheetBar, Source } from "../ui"
import { useApp, useProfileLocation } from "../providers"
import { Tabs } from "../tabs"
import AslFinder from "./asl"
import { PageHead } from "../page-head"
import { DataSource } from "../data-source"
import styles from "./flow.module.css"

const tabs = [
  { id: "studi", label: "Studi aperti", icon: <Microscope aria-hidden="true" size={20} /> },
  { id: "tappe", label: "Le tappe di una cura", icon: <Route aria-hidden="true" size={20} /> },
  { id: "viaggio", label: "Curarsi lontano da casa", icon: <Luggage aria-hidden="true" size={20} /> },
] as const
type Tab = (typeof tabs)[number]["id"]

type Props = {
  sheet: CatalogSheet
  paths: ServicePath[]
  sources: CatalogSource[]
  initialTab?: Tab
}

export default function CureFlow({ sheet, paths, sources, initialTab = "studi" }: Props) {
  const [region, setRegion] = useState<Region | "">("")
  const [tab, setTab] = useState<Tab>(initialTab)
  const { track } = useApp()
  // Ricorda scheda e sezione aperte, per il riquadro «Riprendi il percorso» della tua area.
  useEffect(() => { track({ sheet: { id: sheet.id, name: sheet.name, tab } }) }, [sheet.id, sheet.name, tab, track])


  return (
    <div className={`shell page ${styles.guided}`}>
      <PageHead crumbs={[{ href: "/cura", label: "Percorso di cura" }]} current={sheet.name}
        title={sheet.name} lead={sheet.plain}>
        <div className="row wrap">
          {sheet.id === "diabete-1" && <Link className="button" href="/voce/diabete-1">Apri la scheda completa</Link>}
          {sheet.id === "diabete-1" && tab !== "viaggio" && <button type="button" className="button primary" onClick={() => {
            setTab("viaggio")
            document.getElementById("cura-tab-viaggio")?.focus()
          }}>Trova il riferimento per il tuo percorso</button>}
        </div>
      </PageHead>

      <div className="with-aside">
      <div className="stack">
      <Tabs label="Sezioni della scheda" items={tabs} active={tab} onSelect={setTab} idPrefix="cura">
        {(id, active) => {
          if (id === "viaggio") return <Travel condition={sheet} paths={paths} sources={sources} />
          if (!active) return null
          if (id === "tappe") return <Journey condition={sheet} />
          return <div className="stack">
            {sheet.trial_query_en && <label className="region-field">
              <span><MapPin aria-hidden="true" size={18} />Regione per il riepilogo <small>(facoltativa)</small></span>
              <select value={region} onChange={(event) => setRegion(event.target.value as Region | "")}>
                <option value="">Tutta Italia</option>
                {regions.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>}
            <Trials condition={sheet} region={region} />
          </div>
        }}
      </Tabs>

      {!!sheet.questions.length && <section className="card" aria-labelledby="titolo-domande-percorso">
        <h2 id="titolo-domande-percorso">Domande da portare alla visita</h2>
        <ul className="stack">
          {sheet.questions.map((question, index) => (
            <li key={question} className="stack">
              <p>{question}</p>
              <Ask item={{ id: `${sheet.id}-domanda-${index}`, label: sheet.name, question }} />
            </li>
          ))}
        </ul>
      </section>}
      </div>
      <aside aria-label="La tua scheda e le fonti">
        <SheetBar />
        <CatalogSources ids={sheet.source_ids} sources={sources} />
      </aside>
      </div>
    </div>
  )
}

function CatalogSources({ ids, sources }: { ids: string[]; sources: CatalogSource[] }) {
  const show = ids.flatMap((id) => sources.filter((source) => source.id === id))
  if (!show.length) return null
  return <div className="sources"><p className="sources-title">Fonti dei dati</p>{show.map(({ id, ente, titolo, url, consultato_il }) => (
    <span key={id} className="source"><a href={url} target="_blank" rel="noopener noreferrer">{ente} · {titolo}</a><small>Consultata il {consultato_il}</small></span>
  ))}</div>
}

function Trials({ condition, region }: { condition: CatalogSheet; region: Region | "" }) {
  const { origin } = useProfileLocation()
  const [report, setReport] = useState<TrialReport | null>(null)
  const [error, setError] = useState(false)
  const [all, setAll] = useState(false)

  useEffect(() => {
    if (!condition.trial_query_en) return
    const controller = new AbortController()
    fetch("/api/studi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: condition.id }),
      signal: controller.signal,
    })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: TrialReport) => { if (!controller.signal.aborted) setReport(data) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [condition.id, condition.trial_query_en])

  if (!condition.trial_query_en) return (
    <p className="notice">Questa scheda riunisce forme diverse. Per cercare studi su una forma specifica puoi consultare i registri pubblici. <Source id="ctgov" /> <Source id="ctis" /></p>
  )

  if (error) return <p className="notice">Il registro degli studi non risponde. Puoi consultarlo direttamente: <Source id="ctgov" /></p>
  if (!report) return <p className="loading"><LoaderCircle className="spin" aria-hidden="true" size={22} />Sto leggendo il registro pubblico degli studi…</p>

  const studies = report.italy
  const near = region ? studies.filter((s) => s.centres.some((c) => cityInRegion(c.city, region))) : []
  const byPhase = (a: Study, b: Study) => phaseInfo[topPhase(b)].step - phaseInfo[topPhase(a)].step
  const ordered = studies.map((study) => ({
    ...study, sites: rankByDistance(study.centres, origin, (centre) => cityCoordinates(centre.city)),
  }))
  const sorted = ordered.sort((a, b) => (a.sites[0]?.km ?? Infinity) - (b.sites[0]?.km ?? Infinity) || byPhase(a, b))
  const shown = all ? sorted : sorted.slice(0, 6)
  const max = Math.max(report.italyTotal, ...report.europe.map((e) => e.total), 1)
  const date = new Date(report.fetchedAt).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" })
  const countLabel = report.live || report.europe.length
    ? "studi in reclutamento con sedi in Italia"
    : "studi associati alla scheda con sedi in Italia"

  return (
    <div className="stack">
      <DataSource name="ClinicalTrials.gov, registro pubblico degli studi clinici" href="https://clinicaltrials.gov/"
        date={report.live ? "dati letti dal registro, conservati al massimo un’ora" : `istantanea del ${date}`} />
      <div className="summary">
        <p className="summary-main"><strong>{report.italyTotal}</strong><span>{countLabel}</span></p>
        {region && <p className="summary-main"><strong>{near.length}</strong><span>tra quelli elencati, con una sede in {region}</span></p>}
      </div>

      {report.europe.length > 0 && <section aria-labelledby="titolo-europa" className="card">
        <h2 id="titolo-europa"><Globe2 aria-hidden="true" size={22} />Italia ed Europa a confronto</h2>
        <ul className="bars">
          {[{ italian: "Italia", total: report.italyTotal }, ...report.europe].map((row) => (
            <li key={row.italian}>
              <span className="bar-label">{row.italian}</span>
              <meter className={styles.meter} aria-label={`Studi in ${row.italian}`} min={0} max={max} value={row.total} />
              <span className="bar-value">{row.total} studi</span>
            </li>
          ))}
        </ul>
        <p className="fine">Studi in reclutamento con almeno un centro nel paese. Uno studio può avere centri in più paesi.
          {report.live && report.europe.length < europeCountries.length && " Il confronto include i paesi per cui il registro ha restituito un dato."}
        </p>
      </section>}

      <h2 className="section-h">Gli studi, in parole semplici</h2>
      <p className="hint">Partecipare a uno studio non dipende da te né da noi: lo valuta il centro con il tuo medico. Tocca «Chiedi al medico» per portare la domanda alla visita.</p>
      {shown.length === 0 ? <p>Nessuno studio disponibile nel risultato del registro per questa scheda.</p> : <ul className="studies">
        {shown.map((study) => <StudyCard key={study.id} study={study} region={region} sites={study.sites} />)}
      </ul>}
      {!all && sorted.length > 6 && <button type="button" className="button" onClick={() => setAll(true)}>Mostra tutti i {sorted.length} studi</button>}
      <div className="sources"><p className="sources-title">Fonti dei dati</p><Source id="ctgov" /><Source id="ctis" /><Source id="ricerca" /></div>
    </div>
  )
}

function StudyCard({ study, region, sites }: { study: Study; region: Region | ""; sites: { item: Study["centres"][number]; km?: number }[] }) {
  const phase = phaseInfo[topPhase(study)]
  const first = sites[0]
  const local = region && sites.some(({ item }) => cityInRegion(item.city, region))
  const siteLabel = (centre: Study["centres"][number]) =>
    centre.facility ? `${centre.facility}, ${centre.city}` : `Sede a ${centre.city}`
  const distanceLabel = (km?: number) => km === undefined ? "" : ` · circa ${km} km`
  const kind = { INTERVENTIONAL: "Studio di intervento", OBSERVATIONAL: "Studio osservazionale" }[study.type]
  return (
    <li className="study">
      <div className="study-head">
        <span className="phase" data-step={phase.step}>{phase.label}</span>
        {local && <span className="near"><MapPin aria-hidden="true" size={14} />Nella tua regione</span>}
      </div>
      <p className="study-plain">{kind && <strong>{kind}. </strong>}{phase.plain}</p>
      {first && <p className="study-where"><Building2 aria-hidden="true" size={18} /><span><strong>{siteLabel(first.item)}</strong> · {locationStatus(first.item.status, first.item.recruiting)}{distanceLabel(first.km)}</span></p>}
      {sites.length > 1 && <details>
        <summary className={styles.summary}>Altre sedi in Italia ({sites.length - 1})</summary>
        <ul>{sites.slice(1).map(({ item, km }, i) => <li key={i}>{siteLabel(item)} · {locationStatus(item.status, item.recruiting)}{distanceLabel(km)}</li>)}</ul>
      </details>}
      <div className="study-actions">
        <Ask item={{ id: `studio-${study.id}`, label: `Studio ${study.id} · ${phase.label}`, question: `Lo studio ${study.id} (${phase.label}) ${first ? `(${siteLabel(first.item)}) ` : ""}può essere adatto alla mia situazione? Chi può verificarlo con il centro?` }} />
        <a className="link" href={`https://clinicaltrials.gov/study/${study.id}`} target="_blank" rel="noopener noreferrer">Scheda ufficiale {study.id}<ExternalLink aria-hidden="true" size={15} /></a>
      </div>
    </li>
  )
}

const stages = [
  { icon: Microscope, title: "Ricerca clinica", text: "Il medicinale viene provato in fasi successive su persone volontarie. Possono servire anni." },
  { icon: Landmark, title: "Valutazione europea", text: "L’agenzia europea EMA controlla sicurezza ed efficacia. Poi la Commissione europea autorizza il medicinale." },
  { icon: Hourglass, title: "Decisione italiana", text: "AIFA decide se e come il medicinale è a carico del Servizio Sanitario Nazionale. Per i medicinali autorizzati nel 2021–2024, il tempo mediano dall’autorizzazione europea alla disponibilità in Italia è stato di 393 giorni." },
  { icon: MapPin, title: "La tua regione", text: "Ognuna delle 21 sanità regionali organizza dove e come averlo: centri, farmacie ospedaliere, piani terapeutici." },
  { icon: Check, title: "La tua visita", text: "Lo specialista valuta il tuo caso. Durante l’attesa esistono canali legali di accesso anticipato che solo il medico può attivare." },
]

function Journey({ condition }: { condition: CatalogSheet }) {
  return (
    <div className="stack">
      <h2 className="section-h">Come una nuova cura arriva fino a te</h2>
      <ol className="stages">
        {stages.map(({ icon: Icon, title, text }, i) => (
          <li key={title} style={{ "--i": i } as CSSProperties}>
            <span className="stage-dot" aria-hidden="true"><Icon size={22} strokeWidth={1.8} /></span>
            <div><h3>{i + 1}. {title}</h3><p>{text}</p></div>
          </li>
        ))}
      </ol>
      <div className="card accent">
        <h2><Clock aria-hidden="true" size={22} />Durante l’attesa</h2>
        <p>La legge prevede canali di accesso anticipato (Legge 648/1996, uso compassionevole, Fondo AIFA). Non si chiedono da soli: li valuta e li attiva il medico.</p>
        <Ask item={{ id: `precoce-${condition.id}`, label: "Accesso anticipato", question: `Per la mia ${condition.name.toLowerCase()} esistono terapie approvate in Europa ma non ancora disponibili in Italia, e canali di accesso anticipato applicabili al mio caso?` }} />
      </div>
      <div className="sources"><p className="sources-title">Fonti dei dati</p><Source id="ema" /><Source id="aifa" /><Source id="efpia" /><Source id="early" /></div>
    </div>
  )
}

function Travel({ condition, paths, sources }: { condition: CatalogSheet; paths: ServicePath[]; sources: CatalogSource[] }) {
  const { notify } = useApp()
  const [checked, setChecked] = useState<string[]>([])
  const [kind, setKind] = useState<string>(reminderKinds[0])
  const [date, setDate] = useState("")
  const [before, setBefore] = useState(14)
  const done = checked.length

  function download() {
    if (!isValidDate(date)) { notify("Scegli una data valida"); return }
    const ics = buildIcs({ title: `${kind} · Filo Verde`, date, daysBefore: before, note: `Promemoria per ${condition.name}. Prepara i documenti e, per dubbi, chiedi al medico o alla tua ASL.` })
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url; a.download = "promemoria-filo-verde.ics"; a.click()
    URL.revokeObjectURL(url)
    notify("Promemoria pronto: aprilo per aggiungerlo al calendario")
  }

  return (
    <div className="stack">
      <AslFinder sources={sources} />
      <section className="card" aria-labelledby="titolo-documenti">
        <div className="row-between">
          <h2 id="titolo-documenti"><FileText aria-hidden="true" size={22} />Cosa portare con te</h2>
          <span className="progress-pill">{done} di {travelDocuments.length} pronti</span>
        </div>
        <ul className="checks">
          {travelDocuments.map((d) => {
            const on = checked.includes(d.id)
            return (
              <li key={d.id}>
                <label className="check" data-done={on || undefined}>
                  <input type="checkbox" checked={on} onChange={() => setChecked(on ? checked.filter((x) => x !== d.id) : [...checked, d.id])} />
                  <span className="check-box" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
                  <span><strong>{d.title}</strong><small>{d.plain}</small></span>
                </label>
              </li>
            )
          })}
        </ul>
        <button type="button" className="button" onClick={() => window.print()}>Stampa la lista</button>
      </section>

      <section className="card accent" aria-labelledby="titolo-promemoria">
        <h2 id="titolo-promemoria"><CalendarPlus aria-hidden="true" size={22} />Non perdere una scadenza</h2>
        <p>Crea un promemoria nel calendario del tuo telefono. Lo prepariamo qui, sul tuo dispositivo: non lo vediamo e non lo salviamo.</p>
        <div className="form-grid">
          <label>Che cosa<select value={kind} onChange={(e) => setKind(e.target.value)}>{reminderKinds.map((k) => <option key={k}>{k}</option>)}</select></label>
          <label>Quando scade<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>Avvisami<select value={before} onChange={(e) => setBefore(Number(e.target.value))}>{[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} giorni prima</option>)}</select></label>
        </div>
        <button type="button" className="button primary" onClick={download}><CalendarPlus aria-hidden="true" size={20} />Aggiungi al calendario</button>
      </section>

      <section className="stack" aria-labelledby="titolo-percorsi">
        <h2 id="titolo-percorsi" className="section-h">Percorsi e servizi</h2>
        {paths.map(({ id, label, steps, source_ids }) => (
          <details className="card" key={id}>
            <summary className={styles.summary}>{label}</summary>
            <ol className={styles.steps}>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
            {id === "emergenza" && <a className="link" href="tel:112">Chiama il 112</a>}
            <CatalogSources ids={source_ids} sources={sources} />
          </details>
        ))}
      </section>
      <Ask item={{ id: `viaggio-${condition.id}`, label: "Curarmi fuori regione", question: "Se devo curarmi fuori regione o all’estero, quali autorizzazioni e rimborsi posso chiedere alla mia ASL?" }} />
      <div className="sources"><p className="sources-title">Fonti dei dati</p><Source id="team" /></div>
    </div>
  )
}
