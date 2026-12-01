"use client"

import Link from "next/link"
import { useId, useState, type ReactNode } from "react"
import { ArrowUpRight, Check } from "lucide-react"
import { Tabs } from "@/app/tabs"
import { Ask, Source } from "@/app/ui"
import { displayTitle } from "@/lib/catalog-types"
import {
  buildIngredientProgress, primaryCompletionNote, sortIngredientTrialSites,
  type IngredientProgress, type IngredientStage, type IngredientStageId, type IngredientStageState,
  type IngredientStatus, type IngredientTimeline,
} from "@/lib/molecule-progress"
import { averageAvailabilityDays, daysBetween, localDate, medianAvailabilityDays } from "@/lib/research-timeline"
import { sources } from "@/lib/sources"
import { locationStatus, phaseInfo, type Centre, type Study } from "@/lib/trials"
import ProfessionalMatrix from "./professional-matrix"
import styles from "./ingredient-progress.module.css"

const disclaimer = "Elenco informativo ordinato per stato regolatorio e ordine alfabetico. Non costituisce confronto di efficacia né indicazione terapeutica: la scelta del trattamento spetta esclusivamente al medico specialista."

const fdaPhases = "https://www.fda.gov/patients/drug-development-process/step-3-clinical-research"
const emaAssessment = "https://www.ema.europa.eu/en/human-regulatory-overview/marketing-authorisation/accelerated-assessment"
const primaryDateReference = "https://clinicaltrials.gov/data-api/about-api/study-data-structure#PrimaryCompletionDate"
const aifaNotes = "https://www.aifa.gov.it/note-aifa"
const aifaInstruments = "https://www.aifa.gov.it/registri-e-piani-terapeutici1"

const ordinarySteps = [
  "Verificata nella determina AIFA l’indicazione rimborsata e la classe applicabile alla confezione.",
  "Verificati la Nota AIFA, il Piano Terapeutico o il Registro e, se previsti, i criteri di eleggibilità vigenti.",
  "Verificati con il servizio farmaceutico il PTR, l’eventuale centro prescrittore abilitato e il canale di erogazione.",
]

const statusNames: Record<IngredientStatus, string> = {
  SSN_AVAILABLE: "Rimborsabilità SSN documentata",
  EMA_APPROVED_PENDING_IT: "Autorizzato in UE · iter italiano in attesa",
  EMA_AUTHORISED_IT_UNVERIFIED: "Autorizzato in UE · stato Italia da verificare",
  CLINICAL_TRIAL_ONLY: "Ricerca clinica",
  REFERENCE_CENTERS_ONLY: "Centri di riferimento documentati",
  AIFA_LISTED: "Presente nell’anagrafica AIFA",
  REGULATORY_UNVERIFIED: "Stato regolatorio da verificare",
}

const stageStates: Record<IngredientStageState, string> = {
  complete: "Tappa raggiunta",
  current: "Tappa attuale",
  future: "Tappa successiva",
  unknown: "Stato non documentato",
  documented: "Fase documentata in uno studio storico",
}

const stageNotes: Record<IngredientStageId, { short: string; title: string; text: string; href: string; source: string }> = {
  phase1: {
    short: "Fase 1",
    title: "Sicurezza e tollerabilità",
    text: "I primi studi su persone osservano sicurezza, tollerabilità e comportamento del medicinale nell’organismo. Di solito durano alcuni mesi.",
    href: fdaPhases,
    source: "FDA · Fasi della ricerca clinica",
  },
  phase2: {
    short: "Fase 2",
    title: "Prime verifiche dell’attività e della sicurezza",
    text: "Gli studi su persone con la condizione esaminano i primi effetti, le dosi studiate e gli effetti indesiderati. Una durata indicativa va da alcuni mesi a due anni.",
    href: fdaPhases,
    source: "FDA · Fasi della ricerca clinica",
  },
  phase3: {
    short: "Fase 3",
    title: "Conferma dei risultati su gruppi più ampi",
    text: "Gli studi raccolgono altri dati su efficacia e sicurezza. Una durata indicativa va da uno a quattro anni. Per uno studio specifico fa fede la data riportata nel registro.",
    href: fdaPhases,
    source: "FDA · Fasi della ricerca clinica",
  },
  ema: {
    short: "EMA / UE",
    title: "Valutazione europea",
    text: "EMA valuta le prove e la Commissione europea decide sull’autorizzazione. La valutazione attiva nella procedura centralizzata può richiedere fino a 210 giorni, o 150 con la procedura accelerata ammessa. Le sospensioni del conteggio seguono regole separate.",
    href: emaAssessment,
    source: "EMA · Valutazione delle domande",
  },
  aifa: {
    short: "AIFA / Regione",
    title: "Rimborso in Italia",
    text: `AIFA valuta la rimborsabilità e i servizi regionali organizzano l’accesso. Nel rapporto W.A.I.T. 2025, sui medicinali del campione autorizzati nel 2021–2024, il tempo italiano è stato di ${averageAvailabilityDays} giorni in media e ${medianAvailabilityDays} giorni come mediana.`,
    href: sources.efpia.href,
    source: "EFPIA · Rapporto W.A.I.T. 2025",
  },
  phase4: {
    short: "SSN / Fase 4",
    title: "Disponibilità SSN e sorveglianza",
    text: "La disponibilità nel SSN segue il provvedimento italiano per l’indicazione. Eventuali studi di fase 4 raccolgono informazioni sulla sicurezza e sull’uso nella pratica. Gli studi di fase precedente su altre indicazioni seguono un percorso distinto.",
    href: fdaPhases,
    source: "FDA · Studi dopo l’autorizzazione",
  },
}

function ExternalReference({ href, children }: { href: string; children: ReactNode }) {
  return <a className="link" href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={15} aria-hidden="true" /></a>
}

function dateLabel(date: string) {
  if (!/^\d{4}(?:-\d{2}){0,2}$/u.test(date)) return date
  const full = date.length === 4 ? date + "-01-01" : date.length === 7 ? date + "-01" : date
  const time = new Date(full + "T00:00:00Z")
  return Number.isNaN(time.getTime()) ? date : new Intl.DateTimeFormat("it-IT", {
    timeZone: "UTC", year: "numeric", month: date.length > 4 ? "long" : undefined, day: date.length === 10 ? "numeric" : undefined,
  }).format(time)
}

function DateValue({ date }: { date: string }) {
  return /^\d{4}(?:-\d{2}){0,2}$/u.test(date) ? <time dateTime={date}>{dateLabel(date)}</time> : <>{date}</>
}

function Timeline({ stages, evidence }: { stages: IngredientStage[]; evidence: IngredientTimeline["stageEvidence"] }) {
  const panelId = useId()
  const [selected, setSelected] = useState<IngredientStageId>()
  const stage = stages.find((item) => item.id === selected)
  const detail = stage && { ...stageNotes[stage.id], ...evidence?.[stage.id] }

  return (
    <div className={styles.timeline}>
      <ol className={styles.steps} role="list" aria-label="Sei tappe cliniche e regolatorie">
        {stages.map(({ id, state }, index) => (
          <li key={id} className={styles.step} data-state={state}
            data-joined={state === "complete" && ["complete", "current"].includes(stages[index + 1]?.state) || undefined} aria-current={state === "current" ? "step" : undefined}>
            <button type="button" aria-expanded={id === selected} aria-controls={panelId}
              aria-label={`${stageNotes[id].short} · ${stageStates[state]}`} onClick={() => setSelected(id === selected ? undefined : id)}>
              <span className={styles.stepMark} aria-hidden="true">{state === "complete" ? <Check size={17} /> : index + 1}</span>
              <span>{stageNotes[id].short}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className={styles.definition} id={panelId} hidden={!detail}>
        {stage && detail && (
          <>
            <p><strong>{detail.title}</strong> · {stageStates[stage.state]}</p>
            <p>{detail.text}</p>
            <ExternalReference href={detail.href}>{detail.source}</ExternalReference>
          </>
        )}
      </div>
    </div>
  )
}

function studyPhase(study: Study) {
  return study.phases.filter((phase) => phase !== "NA" && Object.hasOwn(phaseInfo, phase))
    .map((phase) => phaseInfo[phase].label).join(" / ") || "Fase non indicata"
}

function StudyId({ study }: { study: Study }) {
  return <ExternalReference href={`https://clinicaltrials.gov/study/${encodeURIComponent(study.id)}`}>{study.id}</ExternalReference>
}

function StudyCompletion({ study, neutral = false }: { study: Study; neutral?: boolean }) {
  const completion = study.primaryCompletion
  if (!completion?.date) return null
  const status = completion.type === "ESTIMATED" ? "stimato" : completion.type === "ACTUAL" ? "effettivo" : ""
  const prefix = neutral ? "Completamento primario" : "Raccolta dei dati per l’obiettivo principale"
  const qualifier = status === "stimato" ? " · data stimata" : status === "effettivo" ? " · data effettiva" : ""
  const days = status === "stimato" && completion.date.length === 10 ? daysBetween(localDate(), completion.date) : undefined
  const months = days !== undefined && days >= 30 ? Math.round(days / 30.44) : undefined
  const remaining = days === undefined ? "" : days < 0 ? " · stima del registro già trascorsa"
    : months ? ` · fra circa ${months} ${months === 1 ? "mese" : "mesi"}`
    : days > 1 ? " · entro un mese" : ""
  return <p>{prefix}{qualifier} · <strong><DateValue date={completion.date} /></strong>{remaining}</p>
}

const isRecruiting = (centre: Centre) => centre.status === "RECRUITING" || (!centre.status && centre.recruiting)

function TrialDetails({ item, specialist, origin }: { item: IngredientTimeline; specialist: boolean; origin?: [number, number] }) {
  const trials = item.trials ?? []
  const recruitingSites = trials
    .map((study) => ({ ...study, centres: study.centres.filter(isRecruiting), europeanCentres: study.europeanCentres?.filter(isRecruiting) }))
  const scope = recruitingSites.filter((study) => study.overallStatus === "RECRUITING"
    && (specialist || study.centres.length || study.europeanCentres?.length))
  const active = sortIngredientTrialSites(scope, origin)
  const other = specialist ? trials.filter((study) => study.overallStatus !== "RECRUITING") : []
  return (
    <>
      {active.length > 0 && (
        <details className={styles.details}>
          <summary>{specialist ? "Trial in reclutamento e sedi (NCT)" : "Studi in reclutamento e sedi"} · {active.length}</summary>
          <p className="fine">Il principio attivo può essere l’intervento studiato, il confronto o un trattamento di base.
            {origin && " Distanze indicative in linea d’aria tra i centri dei comuni."}
          </p>
          {specialist && <p className="fine">
            Apri il codice NCT e consulta «Contacts and Locations» per i recapiti pubblicati dalle sedi.
            {" "}<Source id="ctis" />
          </p>}
          <ul className={styles.trials}>
            {active.map(({ study, sites }) => (
              <li key={study.id}>
                <p><strong>{studyPhase(study)}</strong>{specialist && <> · {locationStatus(study.overallStatus)} · <StudyId study={study} /></>}</p>
                <StudyCompletion study={study} neutral={specialist} />
                {sites.length > 0 ? (
                  <ul className="plain-list">
                    {sites.map(({ centre, km }, index) => (
                      <li key={index}>
                        {centre.facility ? `${centre.facility.replace(/\s*\/ID#.*$/u, "")} · ` : ""}
                        {[centre.city, centre.country, locationStatus(centre.status, centre.recruiting), km === undefined ? "" : `circa ${km} km`]
                          .filter(Boolean).join(" · ")}
                      </li>
                    ))}
                  </ul>
                ) : <p className="fine">Sedi italiane o europee in reclutamento non indicate nei dati mostrati.</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
      {other.length > 0 && (
        <details className={styles.details}>
          <summary>Altri studi documentati · {other.length}</summary>
          <ul className={styles.trials}>
            {other.map((study) => (
              <li key={study.id}>
                <p><StudyId study={study} /> · {studyPhase(study)} · {locationStatus(study.overallStatus)}</p>
                <StudyCompletion study={study} neutral />
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function badge(item: IngredientTimeline) {
  if (item.demo) return "Iter italiano simulato"
  if (item.status === "EMA_APPROVED_PENDING_IT" && item.aifaDate) return "Autorizzato in UE · stato del rimborso da verificare"
  if (item.phase) return `In fase ${item.phase}`
  if (item.status === "CLINICAL_TRIAL_ONLY" && item.documentedPhase) return `Fase ${item.documentedPhase} documentata`
  return statusNames[item.status]
}

function ProfessionalRegulation({ item, region }: { item: IngredientTimeline; region?: string }) {
  const details = item.professional
  const instrument = details?.instrument
  const regional = region ? details?.regional?.filter((reference) => reference.region === region) : undefined
  const aifa = details?.aifa
  return (
    <dl className={styles.regulation}>
      <div>
        <dt>AIFA · classe o regime</dt>
        <dd>{item.className ?? "Da verificare per l’indicazione"}{aifa && <> · <ExternalReference href={aifa.href}>{aifa.label}</ExternalReference></>}</dd>
      </div>
      {details?.ema && <div><dt>EMA / UE</dt><dd><ExternalReference href={details.ema.href}>{details.ema.label}</ExternalReference></dd></div>}
      <div>
        <dt>Nota, Registro o Piano Terapeutico</dt>
        <dd>{instrument ? <ExternalReference href={instrument.href}>{instrument.label}</ExternalReference> : "Applicabilità da verificare nelle fonti AIFA"}</dd>
      </div>
      <div>
        <dt>PTR e centri prescrittori{region && ` · ${region}`}</dt>
        <dd>{regional?.length ? regional.map((reference) => <p key={reference.href}><ExternalReference href={reference.href}>{reference.label}</ExternalReference></p>) :
          region ? "Informazioni da verificare presso il servizio farmaceutico regionale" : "Da verificare nella Regione in cui operi"}</dd>
      </div>
      {details?.supply && <div><dt>Canale di erogazione</dt><dd>{details.supply}</dd></div>}
    </dl>
  )
}

function OrdinaryChecklist({ item, checked, onCheck }: {
  item: IngredientTimeline
  checked: readonly number[]
  onCheck: (index: number) => void
}) {
  const source = item.professional?.aifa ? undefined : item.source ?? { href: sources.aifa.href, label: sources.aifa.name }
  return (
    <details className={styles.details} open>
      <summary>Checklist per l’accesso tramite SSN · {checked.length}/{ordinarySteps.length}</summary>
      <ul className="checks">
        {ordinarySteps.map((step, index) => {
          const done = checked.includes(index)
          return (
            <li key={step}>
              <label className="check" data-done={done || undefined}>
                <input type="checkbox" checked={done} onChange={() => onCheck(index)} />
                <span className="check-box" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
                <span>{step}</span>
              </label>
            </li>
          )
        })}
      </ul>
      <p className={`sources ${styles.checklistSources}`}>
        {source && <ExternalReference href={source.href}>{source.label}</ExternalReference>}
        <ExternalReference href={aifaNotes}>Note AIFA</ExternalReference>
        <ExternalReference href={aifaInstruments}>AIFA · Elenco dei Registri e Piani Terapeutici</ExternalReference>
      </p>
    </details>
  )
}

function IngredientCard({ item, specialist, origin, region, id, publicAccess, checklist, checklistHref, checked, onCheck }: {
  item: IngredientTimeline
  specialist: boolean
  id: string
  origin?: [number, number]
  region?: string
  publicAccess?: ReactNode
  checklist?: ReactNode
  checklistHref?: string
  checked: readonly number[]
  onCheck: (index: number) => void
}) {
  const titleId = useId()
  const title = displayTitle(item.inn)
  const waiting = item.status === "EMA_APPROVED_PENDING_IT"
  const clinical = item.status === "CLINICAL_TRIAL_ONLY"

  return (
    <article id={id} className={`card ${styles.ingredient}`} aria-labelledby={titleId} tabIndex={-1}>
      <header className={styles.ingredientHead}>
        <div>
          <h3 id={titleId}>{title}</h3>
          {item.indication && <p className="fine">{item.indication}</p>}
        </div>
        <span className={styles.badge} data-status={item.status}>{badge(item)}</span>
      </header>

      {!specialist && waiting && publicAccess}
      {specialist && <ProfessionalRegulation item={item} region={region} />}
      {specialist && item.regulatoryNote && <p>{item.regulatoryNote}</p>}
      <Timeline stages={item.stages} evidence={item.stageEvidence} />
      {item.timelineNote && <p className="fine">{item.timelineNote}</p>}

      {item.evidenceNote && <p className="fine">{item.evidenceNote}</p>}
      {clinical && !item.phase && item.documentedPhase && <p className="fine">La fase riportata è documentata in altri studi del registro. Per questa voce non risulta una fase in reclutamento nei dati mostrati.</p>}
      {item.emaDate && <p className="fine">Autorizzazione europea · <DateValue date={item.emaDate} /></p>}
      {item.aifaDate && <p className="fine">Provvedimento AIFA · <DateValue date={item.aifaDate} /></p>}
      {specialist && item.status === "SSN_AVAILABLE" && <OrdinaryChecklist item={item} checked={checked} onCheck={onCheck} />}
      {specialist && waiting && (checklist ?? (checklistHref
        ? <Link className="button" href={checklistHref}>Apri le checklist di accesso anticipato</Link>
        : <Source id="early" />))}

      {item.anchorStudy?.primaryCompletion?.date && (
        <div className={styles.studyDate}>
          <StudyCompletion study={item.anchorStudy} neutral={specialist} />
          {specialist && <p><strong>Studio di riferimento</strong> · <StudyId study={item.anchorStudy} /> · {studyPhase(item.anchorStudy)}</p>}
          <p className="fine">{primaryCompletionNote} <a href={primaryDateReference} target="_blank" rel="noopener noreferrer">Fonte ClinicalTrials.gov</a></p>
        </div>
      )}
      {item.phase4Studies.length > 0 && (
        <p className="fine">{item.phase4Studies.length === 1 ? "Uno studio" : `${item.phase4Studies.length} studi`} di fase 4 nei dati consultati.{item.status === "SSN_AVAILABLE" && " Riguarda la sorveglianza dopo l’autorizzazione."}</p>
      )}

      <TrialDetails item={item} specialist={specialist} origin={origin} />
      {item.source && (!specialist || (item.source.href !== item.professional?.aifa?.href &&
        (item.status !== "SSN_AVAILABLE" || item.professional?.aifa))) &&
        <ExternalReference href={item.source.href}>{item.source.label}</ExternalReference>}
      {!specialist && (
        <Ask item={{
          id: `principio-${item.inn}-${item.indication ?? ""}`, label: title,
          question: `Come posso leggere i riferimenti pubblici su ${title} insieme allo specialista?`,
        }} />
      )}
    </article>
  )
}

export default function IngredientProgressSection({ items, specialist, origin, region, showMatrix, heading = "Percorso dei principi attivi", publicAccess, checklist, checklistHref }: {
  items: readonly IngredientProgress[]
  specialist: boolean
  origin?: [number, number]
  region?: string
  showMatrix?: boolean
  heading?: string
  publicAccess?: ReactNode
  checklist?: ReactNode
  checklistHref?: string
}) {
  const titleId = useId()
  const [selectedId, setSelectedId] = useState<string>()
  const [checked, setChecked] = useState<Record<string, number[]>>({})
  const groups = buildIngredientProgress(items)
  const molecules = groups.flatMap(({ subgroups }) => subgroups.flatMap(({ molecules }) => molecules))
  const tabs = molecules.map((item) => ({
    id: encodeURIComponent(JSON.stringify([item.inn, item.indication])),
    label: displayTitle(item.inn),
    caption: groups.length > 1 ? badge(item) : undefined,
    item,
  }))
  const first = tabs[0]
  if (!first) return null

  const active = tabs.find(({ id }) => id === selectedId) ?? first
  const cardId = `${titleId}-card`
  const checkKey = JSON.stringify([active.id, region])
  const card = <IngredientCard key={active.id} id={cardId} item={active.item} specialist={specialist} origin={origin} region={region}
    checklist={checklist} checklistHref={checklistHref} checked={checked[checkKey] ?? []} onCheck={toggleCheck} publicAccess={publicAccess} />

  function toggleCheck(index: number) {
    setChecked((previous) => {
      const current = previous[checkKey] ?? []
      return { ...previous, [checkKey]: current.includes(index) ? current.filter((value) => value !== index) : [...current, index] }
    })
  }

  function selectFromMatrix(id: string) {
    setSelectedId(id)
    document.getElementById(tabs.length === 1 ? cardId : `${titleId}-tab-${id}`)?.focus()
  }

  return (
    <section className="stack" aria-labelledby={titleId}>
      <h2 id={titleId}>{heading}</h2>
      <p className="fine">{disclaimer}</p>
      {specialist && showMatrix && <ProfessionalMatrix rows={tabs} onSelect={selectFromMatrix} />}
      {tabs.length === 1 ? card : (
        <div className={styles.picker}>
          <Tabs label="Scegli un principio attivo" items={tabs} active={active.id} idPrefix={titleId} onSelect={setSelectedId}>
            {(_, isActive) => isActive ? card : null}
          </Tabs>
        </div>
      )}
    </section>
  )
}
