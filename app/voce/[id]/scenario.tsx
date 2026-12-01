"use client"

import { useState } from "react"
import { ArrowUpRight, Check, CircleCheck, Clock, FlaskConical, MapPin } from "lucide-react"
import Access from "@/app/access"
import { PageHead } from "@/app/page-head"
import { useApp } from "@/app/providers"
import TrackEntry from "@/app/track-entry"
import { Ask, SheetBar, Source } from "@/app/ui"
import { displayTitle, normalizeCatalog } from "@/lib/catalog-types"
import { cityInRegion, regions } from "@/lib/conditions"
import { channels, type Channel } from "@/lib/content"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import { getScenarioView, type SearchScenario } from "@/lib/search-orchestrator"
import { scenarioReferences } from "@/lib/search-references"
import { sources } from "@/lib/sources"
import ScenarioTrials from "./scenario-trials"
import styles from "./page.module.css"

type Reference = { label: string; href: string }
type ReferenceCentre = { name: string; city: string; region: string; source: Reference }

const copy = {
  emicrania: {
    status: "Principi attivi rimborsati dal SSN per indicazioni selezionate",
    description: "Consulta i riferimenti pubblici sull’emicrania e cerca un centro per le cefalee.",
    question: "Quale centro per le cefalee è il mio riferimento e quali documenti devo portare alla visita?",
    icon: CircleCheck, tone: "ok",
  },
  sla: {
    status: "Ricerca clinica in corso",
    description: "Consulta le fasi degli studi sulla SLA e lo stato delle sedi riportato dal registro pubblico.",
    question: "Quale centro segue il mio percorso e chi può verificare con me gli studi registrati sulla SLA?",
    icon: FlaskConical, tone: "info",
  },
  "brentuximab-vedotin": {
    status: "Autorizzazione europea e attesa in Italia per una nuova indicazione",
    description: "La scheda distingue l’autorizzazione europea del medicinale dall’iter italiano simulato per una nuova indicazione.",
    question: "Quale centro può chiarire l’indicazione e spiegarmi quali passaggi o canali di accesso anticipato potrebbe valutare?",
    icon: Clock, tone: "warn",
  },
  tominersen: {
    status: "Molecola sperimentale",
    description: "Consulta la documentazione pubblica degli studi su tominersen e i riferimenti per la malattia di Huntington.",
    question: "Quale centro specializzato o rete europea può aiutarmi a capire lo stato degli studi sulla malattia di Huntington?",
    icon: FlaskConical, tone: "info",
  },
} as const

const waitReport = "https://www.efpia.eu/media/mnfdwzax/efpia-patients-wait-indicator-2025.pdf#page=18"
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

function ReferenceCentres({ heading, centres, origin, city, region, regional = false }: {
  heading: string; centres: readonly ReferenceCentre[]; origin?: [number, number]; city?: string; region?: string; regional?: boolean
}) {
  const local = regional && region ? centres.filter((item) => normalizeCatalog(item.region) === normalizeCatalog(region)) : []
  const list = (local.length ? local : centres).map((item) => {
    const point = cityCoordinates(item.city)
    return { ...item, km: origin && point ? distanceKm(origin, point) : undefined }
  }).sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || a.city.localeCompare(b.city, "it") || a.name.localeCompare(b.name, "it"))

  return (
    <section className="status-centers" aria-labelledby="scenario-centri">
      <h3 id="scenario-centri"><MapPin aria-hidden="true" size={20} />{heading}{city ? ` · da ${city}` : ""}</h3>
      {regional && region && (
        <p className="fine">{local.length ? `Riferimenti per ${region}.` : `In questa selezione non risultano centri per ${region}. Puoi consultare questi riferimenti in altre regioni.`}</p>
      )}
      <ul className={styles.scenarioList}>
        {list.map((item) => (
          <li key={`${item.city}-${item.name}`}>
            <strong>{item.name}</strong>
            <span>{item.city} · {item.region}{item.km !== undefined && ` · circa ${item.km} km`}</span>
            <ReferenceLink reference={item.source} />
          </li>
        ))}
      </ul>
      {origin && <p className="fine">Distanze indicative in linea d’aria dal centro del comune di domicilio.</p>}
      <p className="fine">Verifica con il centro i contatti e il percorso di accesso.</p>
    </section>
  )
}

function Migraine({ technical }: { technical: boolean }) {
  const medicines = [...scenarioReferences.migraineMolecules].sort((a, b) => a.inn.localeCompare(b.inn, "it"))
  return (
    <section className="status-case" aria-labelledby="scenario-aifa">
      <h2 id="scenario-aifa">Principi attivi rimborsati dal SSN</h2>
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
      {technical && (
        <div className="stack">
          <h3>Elenchi regionali dei centri prescrittori</h3>
          <ul className={styles.scenarioList}>
            {scenarioReferences.migrainePrescribers.map((reference) => <li key={reference.href}><ReferenceLink reference={reference} /></li>)}
          </ul>
        </div>
      )}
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

function Brentuximab({ regionalStep, checklists }: { regionalStep?: string; checklists: boolean }) {
  return (
    <>
      <section className="status-case" aria-labelledby="scenario-iter">
        <h2 id="scenario-iter">Stato regolatorio e accesso</h2>
        <p>Brentuximab vedotin ha un’autorizzazione europea e indicazioni già documentate in Italia. Per la nuova indicazione di questo scenario, lo stato italiano è una simulazione.</p>
        <ul className={styles.scenarioList}>
          <li><ReferenceLink reference={scenarioReferences.europeanAuthorisation} /></li>
          <li><ReferenceLink reference={scenarioReferences.italianStatus} /></li>
        </ul>
        {regionalStep && <p className="notice"><strong>Dato dimostrativo.</strong> {regionalStep}.</p>}
        <p>Per i medicinali autorizzati fra il 2021 e il 2024 considerati nel rapporto W.A.I.T. 2025, l’Italia registra <strong>393 giorni come valore mediano</strong> e 441 giorni in media dall’autorizzazione alla disponibilità. Sono dati nazionali storici e non prevedono i tempi di questo scenario.</p>
        <ReferenceLink reference={{ label: "EFPIA · Rapporto W.A.I.T. 2025", href: waitReport }} />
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
  const origin: [number, number] | undefined = citizen ? [citizen.domicile.lat, citizen.domicile.lng] : undefined
  const view = getScenarioView(scenario, specialist ? "SPECIALIST" : "PUBLIC", region)
  const current = copy[scenario.key]
  const title = scenario.searchType === "MOLECULE" ? displayTitle(scenario.title) : scenario.title
  const Icon = current.icon

  return (
    <article className={`shell page ${styles.entry}`}>
      <PageHead crumbs={[{ href: "/cura", label: "Percorso di cura" }]} current={title} title={title} lead={current.description}>
        {specialist && <p className="fine">{scenario.searchType === "CONDITION" ? "Condizione" : "Molecola"} · Termine del registro <span lang="en">{scenario.enTerm}</span></p>}
      </PageHead>
      <TrackEntry id={scenario.id} title={title} />
      <header className="status-head" data-tone={current.tone}>
        <Icon aria-hidden="true" size={27} />
        <div><h2>{current.status}</h2></div>
        <span className="badge">{specialist ? "Vista specialistica" : "Vista pubblica"}</span>
      </header>
      <details className={styles.profileDetails}>
        <summary>Cambia profilo di prova{region ? ` · ${region}` : ""}</summary>
        <Access stay title="Scegli il profilo per questo risultato" />
      </details>

      <div className={specialist ? "stack" : "with-aside"}>
        <div className="stack">
          {scenario.key === "emicrania" && (
            <>
              <Migraine technical={view.showReimbursementDetails} />
              <ReferenceCentres heading="Centri per le cefalee" centres={scenarioReferences.migraineCentres}
                origin={origin} city={citizen?.city} region={region} regional={specialist} />
            </>
          )}
          {scenario.key === "sla" && (
            <>
              <div className="notice">
                <p>Questa scheda riguarda gli studi clinici. Per il quadro dei percorsi assistenziali e delle terapie disponibili per alcune forme di SLA, consulta l’équipe di riferimento.</p>
                <ReferenceLink reference={{ label: "AIFA · Riferimenti per una forma specifica di SLA", href: "https://www.aifa.gov.it/-/procedura-di-applicazione-managed-entry-agreement-qalsody-sla" }} />
              </div>
              <ScenarioTrials scenario={scenario} technical={view.showTechnicalTrials} origin={origin} city={citizen?.city} />
            </>
          )}
          {scenario.key === "brentuximab-vedotin" && (
            <>
              <Brentuximab regionalStep={view.regionalStep} checklists={view.showAccessChecklists} />
              <ReferenceCentres heading="Riferimenti ematologici" centres={scenarioReferences.oncologyCentres}
                origin={origin} city={citizen?.city} region={region} regional={specialist} />
            </>
          )}
          {scenario.key === "tominersen" && (
            <>
              <ScenarioTrials scenario={scenario} technical={view.showTechnicalTrials} origin={origin} city={citizen?.city} />
              <section className="status-case" aria-labelledby="scenario-reti">
                <h2 id="scenario-reti">Reti e centri per la malattia di Huntington</h2>
                <p>Tominersen è sperimentale. Alla data di consultazione, non risulta autorizzato come medicinale nell’Unione europea o in Italia.</p>
                <ReferenceLink reference={tominersenPip} />
                <ReferenceLink reference={scenarioReferences.huntingtonDirectory} />
                <ReferenceLink reference={scenarioReferences.huntingtonNetwork} />
                {specialist && (
                  <ul className={styles.scenarioList}>
                    <li><ReferenceLink reference={{ label: "AIFA · Accesso precoce e uso off-label", href: sources.early.href }} /></li>
                  </ul>
                )}
              </section>
              <ReferenceCentres heading="Centri di riferimento" centres={scenarioReferences.huntingtonCentres}
                origin={origin} city={citizen?.city} region={region} regional={specialist} />
            </>
          )}
        </div>

        {!specialist && (
          <aside aria-label="La tua scheda">
            <section className="card" aria-labelledby="scenario-domanda">
              <h2 id="scenario-domanda" className="aside-title">Una domanda per il medico</h2>
              <p>{current.question}</p>
              <Ask item={{ id: `scenario-domanda-${scenario.key}`, label: title, question: current.question }} />
            </section>
            <SheetBar />
          </aside>
        )}
      </div>
    </article>
  )
}
