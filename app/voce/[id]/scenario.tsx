"use client"

import { useState } from "react"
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
import { getScenarioView, type SearchScenario } from "@/lib/search-orchestrator"
import { scenarioReferences } from "@/lib/search-references"
import { sources } from "@/lib/sources"
import CentresMap from "./centres-map"
import CountryChart from "./country-chart"
import { AvailabilityTimeline, ResearchTimeline } from "./research-timeline"
import ScenarioTrials, { RecruitingCentres, useTrialReport } from "./scenario-trials"
import styles from "./page.module.css"

type Reference = { label: string; href: string }
type ReferenceCentre = { name: string; city: string; region: string; source: Reference }

const copy = {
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
const tominersenPip = {
  label: "EMA · Piano di sviluppo pediatrico di tominersen",
  href: "https://www.ema.europa.eu/en/medicines/human/paediatric-investigation-plans/emea-002546-pip01-19",
}

function ReferenceLink({ reference }: { reference: Reference }) {
  return (
    <a className="link" href={reference.href} target="_blank" rel="noopener noreferrer">
      {reference.label}<ArrowUpRight aria-hidden="true" size={16} />
    </a>
  )
}

function ReferenceCentres({ heading, centres, origin, city, note }: {
  heading: string; centres: readonly ReferenceCentre[]; origin?: [number, number]; city?: string; note: string
}) {
  return <CentresMap id="scenario-centri" heading={heading} origin={origin} city={city} note={note}
    centres={centres.map((centre) => ({ ...centre, id: `${centre.city}-${centre.name}` }))} />
}

function ActiveIngredients({ technical, sla }: { technical: boolean; sla: boolean }) {
  const medicines = [...(sla ? scenarioReferences.slaMolecules : scenarioReferences.migraineMolecules)].sort((a, b) => a.inn.localeCompare(b.inn, "it"))
  return (
    <section className="status-case" aria-labelledby="scenario-aifa">
      <h2 id="scenario-aifa">Principi attivi rimborsati dal SSN</h2>
      {sla && <p>Il rimborso riguarda indicazioni specifiche. Per esempio, quello del tofersen è documentato per la SLA associata a mutazione SOD1.</p>}
      <p>Elenco amministrativo e informativo in ordine alfabetico. Non è un suggerimento terapeutico. Il rimborso si applica alle indicazioni e alle condizioni documentate da AIFA.</p>
      {technical ? (
        <ul className={styles.scenarioList}>
          {medicines.map((item) => (
            <li key={item.inn}>
              <h3>{item.inn}</h3>
              <p><strong>{item.className}</strong> · {item.reference}</p>
              <ReferenceLink reference={item.source} />
            </li>
          ))}
        </ul>
      ) : <ul className="plain-list">{medicines.map(({ inn }) => <li key={inn}>{inn}</li>)}</ul>}
      {technical && !sla && (
        <div className="stack">
          <h3>Elenchi regionali dei centri prescrittori</h3>
          <ul className={styles.scenarioList}>
            {scenarioReferences.migrainePrescribers.map((reference) => <li key={reference.href}><ReferenceLink reference={reference} /></li>)}
          </ul>
        </div>
      )}
      {sla && <ReferenceLink reference={scenarioReferences.slaTofersen} />}
      <Source id="aifa" />
    </section>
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

function Brentuximab({ checklists }: { checklists: boolean }) {
  return (
    <>
      <section className="status-case" aria-labelledby="scenario-iter">
        <h2 id="scenario-iter">Stato regolatorio e accesso</h2>
        <p>Brentuximab vedotin ha un’autorizzazione europea e indicazioni già documentate in Italia. Per la nuova indicazione di questo scenario, lo stato italiano è una simulazione.</p>
        <ul className={styles.scenarioList}>
          <li><ReferenceLink reference={scenarioReferences.europeanAuthorisation} /></li>
          <li><ReferenceLink reference={scenarioReferences.italianStatus} /></li>
        </ul>
      </section>
      {checklists ? (
        <section className="stack" aria-labelledby="scenario-checklist">
          <h2 id="scenario-checklist">Checklist di accesso anticipato</h2>
          <p>Il centro e il medico valutano requisiti e indicazione secondo le procedure vigenti. Le checklist si riferiscono ai canali generali di accesso.</p>
          {channels.map((channel) => <AccessChecklist key={channel.id} channel={channel} />)}
          <div className="sources">
            <ReferenceLink reference={aifaContacts} />
            <ReferenceLink reference={ethicsCommittees} />
            <ReferenceLink reference={unionRegister} />
          </div>
        </section>
      ) : (
        <section className="status-case" aria-labelledby="scenario-accesso-precoce">
          <h2 id="scenario-accesso-precoce">Cosa chiedere al centro</h2>
          <p>Il medico può verificare se per quella indicazione esiste un percorso di accesso anticipato. Tra i canali previsti ci sono la Legge 648/1996, l’uso compassionevole e il Fondo nazionale AIFA.</p>
          <Source id="early" />
        </section>
      )}
    </>
  )
}

export default function ScenarioPage({ scenario }: { scenario: SearchScenario }) {
  const { profile } = useApp()
  const specialist = profile?.kind === "professionista"
  const citizen = profile?.kind === "cittadino" ? profile : undefined
  const region = citizen?.region ?? (profile?.kind === "professionista" ? regions.find((item) => cityInRegion(profile.order, item)) : undefined)
  const city = citizen?.city ?? (profile?.kind === "professionista" ? profile.order : undefined)
  const origin: [number, number] | undefined = citizen ? [citizen.domicile.lat, citizen.domicile.lng] : city ? cityCoordinates(city) : undefined
  const view = getScenarioView(scenario, specialist ? "SPECIALIST" : "PUBLIC", region)
  const current = copy[scenario.key]
  const title = scenario.searchType === "MOLECULE" ? displayTitle(scenario.title) : scenario.title
  const sla = scenario.key === "sla"
  const tominersen = scenario.key === "tominersen"
  const research = sla || tominersen
  const result = useTrialReport(research ? scenario.id : undefined)
  const report = result.state === "ready" ? result.report : undefined
  const active = Boolean(report?.italy.some(isActiveStudy))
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

      {scenario.searchType === "CONDITION" && <ActiveIngredients technical={sla ? specialist : view.showReimbursementDetails} sla={sla} />}

      {scenario.key === "brentuximab-vedotin" && <AvailabilityTimeline demo regionalStep={view.regionalStep} />}
      {report && active && <ResearchTimeline report={report} specialist={specialist} />}
      {tominersen && report && !active && <section className="card" aria-labelledby="tempi-sperimentale">
        <h2 id="tempi-sperimentale">Tempi di disponibilità</h2>
        <p>Nei dati consultati non risulta una data pubblicata per l’eventuale autorizzazione o disponibilità in Italia.</p>
      </section>}

      {scenario.key === "emicrania" && (
        <ReferenceCentres heading="Centri cefalee SSN più vicini" centres={scenarioReferences.migraineCentres}
          origin={origin} city={city} note="Selezione di ambulatori per le cefalee verificati sulle fonti pubbliche degli ospedali." />
      )}
      {sla && (
        <ReferenceCentres heading="Centri SSN di riferimento per la SLA" centres={scenarioReferences.slaCentres}
          origin={origin} city={city} note="Selezione dall’elenco del Ministero della Salute e dell’Istituto Superiore di Sanità." />
      )}
      {scenario.key === "brentuximab-vedotin" && (
        <>
          <ReferenceCentres heading="Centri ematologici più vicini" centres={scenarioReferences.oncologyCentres}
            origin={origin} city={city} note="Riferimenti ospedalieri per orientarsi. L’accesso per l’indicazione simulata va verificato con il centro." />
          <Brentuximab checklists={view.showAccessChecklists} />
        </>
      )}
      {tominersen && (
        <ReferenceCentres heading="Centri di riferimento per la malattia di Huntington" centres={scenarioReferences.huntingtonCentres}
          origin={origin} city={city} note="Selezione di centri di diagnosi e cura dal portale del Ministero e dell’ISS." />
      )}
      {report && active && <RecruitingCentres report={report} origin={origin} city={city} />}
      {tominersen && (
        <section className="status-case" aria-labelledby="scenario-reti">
          <h2 id="scenario-reti">Reti e riferimenti per la malattia di Huntington</h2>
          <p>Alla data della consultazione, tominersen risulta sperimentale nell’Unione europea e in Italia.</p>
          <ReferenceLink reference={tominersenPip} />
          <ReferenceLink reference={scenarioReferences.huntingtonDirectory} />
          <ReferenceLink reference={scenarioReferences.huntingtonNetwork} />
          {specialist && <ReferenceLink reference={{ label: "AIFA · Accesso precoce e uso off-label", href: sources.early.href }} />}
        </section>
      )}

      {research && <ScenarioTrials result={result} technical={view.showTechnicalTrials} sla={sla} />}
      {sla && report && <CountryChart report={report} />}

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
