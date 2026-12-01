"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { ArrowUpRight, Check, CircleCheck, Clock, FlaskConical } from "lucide-react"
import { PageHead } from "@/app/page-head"
import { useApp } from "@/app/providers"
import TrackEntry from "@/app/track-entry"
import { Ask, SheetBar, Source } from "@/app/ui"
import { displayTitle } from "@/lib/catalog-types"
import { cityInRegion, regions } from "@/lib/conditions"
import { channels, type Channel } from "@/lib/content"
import { cityCoordinates } from "@/lib/geo"
import { isActiveStudy } from "@/lib/research-timeline"
import type { IngredientProgress } from "@/lib/molecule-progress"
import { getScenarioView, type SearchScenario } from "@/lib/search-orchestrator"
import { slaAssociations } from "@/lib/sla-associations"
import { scenarioReferences } from "@/lib/search-references"
import { sources } from "@/lib/sources"
import { t1dReferences } from "@/lib/t1d-references"
import CentresMap, { type MapCentre } from "./centres-map"
import CountryChart from "./country-chart"
import IngredientProgressSection from "./ingredient-progress"
import { AvailabilityTimeline, ResearchTimeline } from "./research-timeline"
import ScenarioTrials, { trialCentres, useTrialReport } from "./scenario-trials"
import styles from "./page.module.css"

type Reference = { label: string; href: string }
type ReferenceCentre = Omit<MapCentre, "id"> & { region: string; source: Reference }

const copy = {
  "diabete-1": {
    status: "Disponibile tramite SSN · trattamento insulinico",
    description: "Il diabete di tipo 1 riduce la produzione di insulina. Le fonti distinguono il trattamento insulinico dalla ricerca e dai medicinali autorizzati per stadi specifici.",
    question: "Quale centro diabetologico segue il mio percorso e a chi posso rivolgermi per informazioni sugli studi aperti?",
    icon: CircleCheck, tone: "ok",
  },
  emicrania: {
    status: "Disponibile tramite SSN per indicazioni specifiche",
    description: "Consulta i riferimenti pubblici sull’emicrania e cerca un centro per le cefalee.",
    question: "Quale centro per le cefalee è il mio riferimento e quali documenti devo portare alla visita?",
    icon: CircleCheck, tone: "ok",
  },
  sla: {
    status: "Ricerca clinica attiva",
    description: "Consulta le fasi degli studi sulla SLA e lo stato delle sedi riportato dal registro pubblico.",
    question: "Quale centro segue il mio percorso e chi può verificare con me gli studi registrati sulla SLA?",
    icon: FlaskConical, tone: "info",
  },
  "brentuximab-vedotin": {
    status: "Approvato EMA · in attesa in Italia nello scenario dimostrativo",
    description: "La scheda distingue l’autorizzazione europea del medicinale dall’iter italiano simulato per una nuova indicazione.",
    question: "Quale centro può chiarire l’indicazione e spiegarmi quali passaggi o canali di accesso anticipato potrebbe valutare?",
    icon: Clock, tone: "warn",
  },
  teplizumab: {
    status: "Autorizzato nell’UE · rimborso SSN da verificare",
    description: "La determina italiana consultata documenta la classe C(nn) per una confezione con indicazione nel diabete di tipo 1 in stadio 2.",
    question: "Quale centro può chiarire l’indicazione autorizzata e verificare lo stato di disponibilità in Italia?",
    icon: Clock, tone: "warn",
  },
  tominersen: {
    status: "Nessun medicinale autorizzato",
    description: "Consulta la documentazione pubblica degli studi su tominersen e i riferimenti per la malattia di Huntington.",
    question: "Quale centro specializzato o rete europea può aiutarmi a capire lo stato degli studi sulla malattia di Huntington?",
    icon: FlaskConical, tone: "info",
  },
} as const

const aifaContacts = {
  label: "AIFA · Ufficio Accessi Precoci",
  href: "https://www.aifa.gov.it/it/ufficio-accessi-precoci",
}
const ethicsCommittees = {
  label: "AIFA · Centro di coordinamento dei Comitati etici",
  href: "https://www.aifa.gov.it/centro-coordinamento-comitati-etici",
}
const unionRegister = {
  label: "Commissione europea · Registro delle autorizzazioni",
  href: "https://ec.europa.eu/health/documents/community-register/html/h794.htm",
}
function ReferenceLink({ reference }: { reference: Reference }) {
  return (
    <a className="link" href={reference.href} target="_blank" rel="noopener noreferrer">
      {reference.label}<ArrowUpRight aria-hidden="true" size={16} />
    </a>
  )
}

function ReferenceCentres({ heading, centres, origin, city, note, trialSites, associations, associationsLabel, associationsNote, priorityRegions }: {
  heading: string; centres: readonly ReferenceCentre[]; origin?: [number, number]; city?: string; note: string
  trialSites?: MapCentre[]; associations?: readonly MapCentre[]; associationsLabel?: string; associationsNote?: ReactNode; priorityRegions?: readonly string[]
}) {
  type View = "ssn" | "associations" | "trial"
  const [view, setView] = useState<View>("ssn")
  const views: { id: View; label: string; heading: string; note: ReactNode; centres: readonly MapCentre[] }[] = [
    { id: "ssn", label: "Centri SSN", heading, note, centres: centres.map((centre) => ({ ...centre, id: `${centre.city}-${centre.name}` })) },
  ]
  if (associations?.length) views.push({
    id: "associations", label: "Reti associative", heading: associationsLabel ?? "Reti associative per la SLA",
    note: associationsNote ?? <>Enti e reti territoriali del Terzo Settore. Iscrizione verificata nell’elenco del 1° dicembre 2026. I punti indicano il comune di riferimento. Per recapiti e attività consulta l’ente. <a href="https://servizi.lavoro.gov.it/runts/it-it/Lista-enti" target="_blank" rel="noopener noreferrer">Elenco RUNTS</a></>,
    centres: associations,
  })
  if (trialSites?.length) views.push({
    id: "trial", label: "Sedi in reclutamento", heading: "Sedi italiane in reclutamento",
    note: "ClinicalTrials.gov · Stato di reclutamento dichiarato per la singola sede.", centres: trialSites,
  })
  const active = views.find(({ id }) => id === view) ?? views[0]
  const controls = views.length > 1 ? (
    <div className={styles.centreViews} role="group" aria-label="Vista della mappa">
      {views.map(({ id, label }) => (
        <button key={id} type="button" className={`button ${id === active.id ? "primary" : ""}`}
          aria-pressed={id === active.id} aria-controls="scenario-map" onClick={() => setView(id)}>{label}</button>
      ))}
    </div>
  ) : undefined

  return (
    <div id="scenario-map">
      <CentresMap id="scenario-centri" controls={controls} heading={active.heading} origin={origin} city={city}
        note={active.note} centres={active.centres} priorityRegions={active.id === "ssn" ? priorityRegions : undefined} />
    </div>
  )
}

function AccessChecklist({ channel }: { channel: Channel }) {
  const [checked, setChecked] = useState<Set<string>>(() => new Set())
  const items = channel.steps.length + channel.documents.length

  function toggle(key: string) {
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <details className="card">
      <summary>{channel.title} · {checked.size}/{items}</summary>
      <p className="fine">{channel.law}</p>
      <p>{channel.when}</p>
      {([{ label: "Passaggi", entries: channel.steps }, { label: "Documenti", entries: channel.documents }]).map(({ label, entries }) => (
        <section key={label} className={styles.checklistGroup}>
          <h4>{label}</h4>
          <ul className="checks">
            {entries.map((text, index) => {
              const key = `${label}-${index}`
              const selected = checked.has(key)
              return (
                <li key={key}>
                  <label className="check" data-done={selected || undefined}>
                    <input type="checkbox" checked={selected} onChange={() => toggle(key)} />
                    <span className="check-box" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
                    <span>{text}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <h4>Chi contattare</h4>
      <ul className="plain-list">{channel.contacts.map((contact) => <li key={contact}>{contact}</li>)}</ul>
      <Source id={channel.source} />
    </details>
  )
}

function EarlyAccess() {
  return (
    <section className="stack" id="scenario-checklist" aria-labelledby="titolo-scenario-checklist">
      <h3 id="titolo-scenario-checklist">Checklist di accesso anticipato</h3>
      <p>Il centro e il medico valutano i requisiti e l’indicazione secondo le procedure vigenti.</p>
      {channels.map((channel) => <AccessChecklist key={channel.id} channel={channel} />)}
      <div className="sources">
        <ReferenceLink reference={aifaContacts} />
        <ReferenceLink reference={ethicsCommittees} />
        <ReferenceLink reference={unionRegister} />
      </div>
    </section>
  )
}

export default function ScenarioPage({ scenario, items, trialArchiveDate }: {
  scenario: SearchScenario; items: readonly IngredientProgress[]; trialArchiveDate?: string
}) {
  const { profile } = useApp()
  const specialist = profile?.kind === "professionista"
  const citizen = profile?.kind === "cittadino" ? profile : undefined
  const region = citizen?.region ?? (profile?.kind === "professionista" ? regions.find((item) => cityInRegion(profile.order, item)) : undefined)
  const city = citizen?.city ?? (profile?.kind === "professionista" ? profile.order : undefined)
  const origin: [number, number] | undefined = citizen ? [citizen.domicile.lat, citizen.domicile.lng] : city ? cityCoordinates(city) : undefined
  const view = getScenarioView(scenario, specialist ? "SPECIALIST" : "PUBLIC", region)
  const current = copy[scenario.key]
  const title = scenario.searchType === "MOLECULE" ? displayTitle(scenario.title) : scenario.title
  const diabetes = scenario.key === "diabete-1"
  const sla = scenario.key === "sla"
  const tominersen = scenario.key === "tominersen"
  const research = sla || tominersen
  const linkedTrials = tominersen || scenario.key === "teplizumab"
  const result = useTrialReport(research || diabetes || linkedTrials ? scenario.id : undefined)
  const diabetesTeplizumab = useTrialReport(diabetes && specialist ? "scenario:teplizumab" : undefined)
  const report = result.state === "ready" ? result.report : undefined
  const active = Boolean(report?.italy.some(isActiveStudy))
  const trialSites = report ? trialCentres(report.italy) : undefined
  const moleculeReport = linkedTrials ? report : diabetesTeplizumab.state === "ready" ? diabetesTeplizumab.report : undefined
  const ingredients = moleculeReport ? items.map((item) => {
    if (!linkedTrials && item.inn !== "teplizumab") return item
    const linkedStudies = [...moleculeReport.italy, ...(moleculeReport.europeanStudies ?? [])]
    const recorded = item.trials ?? []
    const studies = [...recorded, ...linkedStudies.filter((study) =>
      !diabetes || recorded.some((entry) => entry.id === study.id),
    )]
    return { ...item, trials: [...new Map(studies.map((study) => [study.id, study])).values()] }
  }) : items
  const status = research && active ? "Ricerca clinica attiva"
    : sla && !report ? "Ricerca clinica · verifica del registro"
    : sla && !active ? "Ricerca clinica · nessuno studio attivo nei dati mostrati"
    : tominersen && report && report.italy.length >= report.italyTotal && !report.italy.some((study) => !study.overallStatus) ? "Nessun medicinale autorizzato · nessuno studio attivo con sedi italiane"
    : current.status
  const Icon = current.icon

  return (
    <article className={`shell page ${styles.entry}`}>
      <PageHead crumbs={[{ href: "/cura", label: "Percorso di cura" }]} current={title} title={title}>
        {specialist && <p className="fine">{scenario.searchType === "CONDITION" ? "Condizione" : "Molecola"} · Termine del registro <span lang="en">{scenario.enTerm}</span></p>}
      </PageHead>
      <TrackEntry id={scenario.id} title={title} />
      <header className={`status-head ${styles.regulatory}`} data-tone={current.tone}>
        <Icon aria-hidden="true" size={30} />
        <div>
          <span className={styles.regulatoryLabel}>Stato regolatorio</span>
          <h2>{status}</h2>
          <p>{current.description}</p>
          {sla && <p><strong>Disponibilità SSN per forme specifiche di SLA.</strong> Gli studi riguardano domande di ricerca distinte.</p>}
        </div>
        <span className="badge">{specialist ? "Vista specialistica" : "Vista pubblica"}</span>
      </header>

      <IngredientProgressSection items={ingredients} specialist={specialist} origin={origin} region={region}
        showMatrix={scenario.searchType === "CONDITION"}
        heading={scenario.searchType === "CONDITION" ? "Principi attivi" : "Sviluppo clinico e regolatorio"}
        checklist={view.showAccessChecklists ? <EarlyAccess /> : undefined} />
      {trialArchiveDate && <p className="fine">
        Studi collegati da un’istantanea di ClinicalTrials.gov del <time dateTime={trialArchiveDate}>{new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "Europe/Rome" }).format(new Date(trialArchiveDate))}</time>.
        Il rimborso riguarda le indicazioni documentate. La disponibilità locale va verificata con il centro.
      </p>}
      {scenario.key === "emicrania" && specialist && <section className="card">
        <h2>Elenchi regionali dei centri prescrittori</h2>
        <ul className={styles.scenarioList}>
          {scenarioReferences.migrainePrescribers.map((reference) => <li key={reference.href}><ReferenceLink reference={reference} /></li>)}
        </ul>
      </section>}


      {scenario.key === "teplizumab" && <AvailabilityTimeline authorisationDate="2026-01-08" italianDate="2026-11-04" />}
      {scenario.key === "brentuximab-vedotin" && <AvailabilityTimeline demo regionalStep={view.regionalStep} />}
      {(sla || diabetes) && report && active && <ResearchTimeline report={report} />}
      {tominersen && report && !active && <section className="card" aria-labelledby="tempi-sperimentale">
        <h2 id="tempi-sperimentale">Tempi di disponibilità</h2>
        <p>Nei dati consultati non risulta una data pubblicata per l’eventuale autorizzazione o disponibilità in Italia.</p>
      </section>}

      {diabetes && (
        <ReferenceCentres heading="Centri SSN per il diabete di tipo 1" centres={t1dReferences.centres}
          note="Selezione di servizi diabetologici documentati dalle aziende sanitarie. Verifica le modalità di accesso nella scheda della struttura."
          origin={origin} city={city} trialSites={trialSites} associations={t1dReferences.associations}
          associationsLabel="Reti associative per il diabete di tipo 1"
          associationsNote={<>Associazioni con attività sul diabete di tipo 1. I punti indicano i comuni di riferimento. <a href="https://servizi.lavoro.gov.it/runts/it-it/Lista-enti" target="_blank" rel="noopener noreferrer">Elenco RUNTS</a></>} />
      )}
      {scenario.key === "emicrania" && (
        <ReferenceCentres heading="Centri cefalee SSN più vicini" centres={scenarioReferences.migraineCentres}
          origin={origin} city={city} note="Selezione di ambulatori per le cefalee verificati sulle fonti pubbliche degli ospedali." />
      )}
      {sla && (
        <ReferenceCentres heading="Centri SSN di riferimento per la SLA" centres={scenarioReferences.slaCentres} priorityRegions={["Lazio", "Campania"]}
          origin={origin} city={city} trialSites={trialSites} associations={slaAssociations} note="Selezione dall’elenco del Ministero della Salute e dell’Istituto Superiore di Sanità. Lazio e Campania in cima all’elenco." />
      )}
      {scenario.key === "brentuximab-vedotin" && (
        <>
          <ReferenceCentres heading="Centri ematologici più vicini" centres={scenarioReferences.oncologyCentres}
            origin={origin} city={city} note="Riferimenti ospedalieri per orientarsi. L’accesso per l’indicazione simulata va verificato con il centro." />
          <section className="status-case" aria-labelledby="scenario-iter">
            <h2 id="scenario-iter">Informazioni sull’accesso</h2>
            <p>Per le indicazioni già documentate in Italia, consulta la determina AIFA.</p>
            <ReferenceLink reference={scenarioReferences.italianStatus} />
            {!specialist && <p>Il medico può verificare i canali di accesso anticipato per un’indicazione specifica. <Source id="early" /></p>}
          </section>
        </>
      )}
      {tominersen && (
        <ReferenceCentres heading="Centri di riferimento per la malattia di Huntington" centres={scenarioReferences.huntingtonCentres}
          origin={origin} city={city} trialSites={trialSites} note="Selezione di centri di diagnosi e cura dal portale del Ministero e dell’ISS." />
      )}
      {tominersen && (
        <section className="status-case" aria-labelledby="scenario-reti">
          <h2 id="scenario-reti">Reti e riferimenti per la malattia di Huntington</h2>
          <p>Alla data della consultazione, tominersen risulta sperimentale nell’Unione europea e in Italia.</p>
          <ReferenceLink reference={scenarioReferences.tominersenDevelopment} />
          <ReferenceLink reference={scenarioReferences.huntingtonDirectory} />
          <ReferenceLink reference={scenarioReferences.huntingtonNetwork} />
          {specialist && <ReferenceLink reference={{ label: "AIFA · Accesso precoce e uso off-label", href: sources.early.href }} />}
        </section>
      )}

      {(research || diabetes || scenario.key === "teplizumab") && <ScenarioTrials result={result} technical={view.showTechnicalTrials} sla={sla} />}
      {(sla || diabetes) && report && <CountryChart report={report} />}

      {diabetes && <section className="card" aria-labelledby="diabete-riferimenti">
        <h2 id="diabete-riferimenti">Fonti e servizi per il diabete di tipo 1</h2>
        <div className="row wrap">
          <ReferenceLink reference={{ label: "Ministero della Salute · Diabete mellito tipo 1", href: "https://www.salute.gov.it/new/it/tema/diabete/diabete-mellito-tipo-1/" }} />
          {!specialist && <Link className="link" href="/cura?scheda=diabete-1&sezione=viaggio">ASL, documenti e servizi</Link>}
        </div>
      </section>}

      {!specialist && (
        <aside className="stack" aria-label="La tua scheda">
          <section className="card" aria-labelledby="scenario-domanda">
            <h2 id="scenario-domanda" className="aside-title">Una domanda per il medico</h2>
            <p>{current.question}</p>
            <Ask item={{ id: `scenario-domanda-${scenario.key}`, label: title, question: current.question }} />
          </section>
          <SheetBar />
        </aside>
      )}
    </article>
  )
}
