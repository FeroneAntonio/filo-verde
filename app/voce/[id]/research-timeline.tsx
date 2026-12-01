import { CalendarClock } from "lucide-react"
import type { ReactNode } from "react"
import { averageAvailabilityDays, daysBetween, medianAvailabilityDays, observedTimeline, timelineStudy } from "@/lib/research-timeline"
import { sources } from "@/lib/sources"
import { phaseInfo, type TrialReport } from "@/lib/trials"
import styles from "./page.module.css"

const registryDates = "https://clinicaltrials.gov/data-api/about-api/study-data-structure#PrimaryCompletionDate"
const clinicalPhases = "https://www.fda.gov/patients/drug-development-process/step-3-clinical-research"

function dateLabel(date: string) {
  const full = date.length === 4 ? date + "-01-01" : date.length === 7 ? date + "-01" : date
  const time = new Date(full + "T00:00:00Z")
  if (Number.isNaN(time.getTime())) return date
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: "UTC", year: "numeric", month: date.length > 4 ? "long" : undefined, day: date.length === 10 ? "numeric" : undefined,
  }).format(time)
}

function duration(days?: number, exact = true) {
  if (days === undefined) return
  if (days < 31) return exact ? `${days} ${days === 1 ? "giorno" : "giorni"}` : "meno di un mese"
  const months = Math.round(days / 30.44)
  return `circa ${months} ${months === 1 ? "mese" : "mesi"}`
}

function Timeline({ stops }: { stops: readonly { title: string; detail: ReactNode }[] }) {
  return (
    <ol className={styles.timeline}>
      {stops.map(({ title, detail }) => <li key={title}><strong>{title}</strong><span>{detail}</span></li>)}
    </ol>
  )
}

export function ResearchTimeline({ report, specialist }: { report: TrialReport; specialist: boolean }) {
  const study = timelineStudy(report)
  if (!study) return null
  const asOf = report.fetchedAt.slice(0, 10)
  const { elapsedDays, remainingDays } = observedTimeline(study, asOf)
  const elapsed = duration(elapsedDays, study.start?.length === 10)
  const remaining = duration(remainingDays, study.primaryCompletion?.date.length === 10)
  const elapsedEstimate = study.primaryCompletion?.type === "ESTIMATED" && (daysBetween(asOf, study.primaryCompletion.date) ?? 0) < 0
  const phases = study.phases.filter((phase) => Object.hasOwn(phaseInfo, phase) && phase !== "NA")
    .map((phase) => phaseInfo[phase].label).join(" / ")

  return (
    <section className={`card ${styles.timing}`} aria-labelledby="tempi-studio">
      <h2 id="tempi-studio"><CalendarClock aria-hidden="true" size={22} /> Tempi della ricerca</h2>
      <p>Un esempio tra gli studi attivi con sedi italiane{phases && ` · ${phases}`}{specialist && <> · <a href={`https://clinicaltrials.gov/study/${encodeURIComponent(study.id)}`}>{study.id}</a></>}.</p>
      <Timeline stops={[
        { title: study.startType === "ESTIMATED" ? "Avvio previsto" : "Avvio registrato", detail: study.start ? dateLabel(study.start) : "Data non indicata" },
        { title: report.live ? "Ultima consultazione" : "Data dell’istantanea", detail: `${dateLabel(asOf)}${elapsed ? ` · ${elapsed} dall’avvio` : ""}` },
        { title: study.primaryCompletion?.type === "ACTUAL" ? "Rilevazione esito principale conclusa" : "Rilevazione esito principale", detail: study.primaryCompletion
          ? `${dateLabel(study.primaryCompletion.date)}${study.primaryCompletion.type === "ESTIMATED" ? " · stima del registro" : ""}${remaining ? ` · mancano ${remaining}` : elapsedEstimate ? " · stima già trascorsa" : ""}`
          : "Data non indicata" },
      ]} />
      <p className="fine">Il tempo residuo è la differenza tra la data della consultazione e la data stimata di raccolta dell’esito principale. L’eventuale disponibilità del medicinale segue un iter separato.</p>
      <p className="fine">Come riferimento generale, la fase 2 può durare da alcuni mesi a 2 anni e la fase 3 da 1 a 4 anni. <a href={clinicalPhases}>Durate indicative FDA</a> · <a href={registryDates}>Definizioni di ClinicalTrials.gov</a></p>
    </section>
  )
}

export function AvailabilityTimeline({ demo = false, regionalStep }: { demo?: boolean; regionalStep?: string }) {
  const start = "2026-07-01"
  const asOf = new Date().toISOString().slice(0, 10)
  const elapsed = demo ? Math.max(0, daysBetween(start, asOf) ?? 0) : undefined
  const remaining = elapsed === undefined ? undefined : Math.max(0, medianAvailabilityDays - elapsed)

  return (
    <section className={`card ${styles.timing}`} aria-labelledby="tempi-accesso">
      <h2 id="tempi-accesso"><CalendarClock aria-hidden="true" size={22} /> Tempi dell’iter in Italia</h2>
      {demo && <p>Simulazione per una nuova indicazione. {regionalStep && `${regionalStep}.`}</p>}
      <Timeline stops={[
        { title: demo ? "Avvio simulato" : "Autorizzazione europea", detail: demo ? dateLabel(start) : "Inizio del riferimento storico" },
        { title: "Valutazione in Italia", detail: elapsed === undefined ? "Durata variabile per indicazione" : `${duration(elapsed)} trascorsi nell’esempio` },
        { title: "Riferimento storico nazionale", detail: <><strong>{medianAvailabilityDays} giorni</strong> di mediana{remaining === undefined ? "" : remaining > 0 ? ` · mancano ${duration(remaining)} nell’esempio` : " · soglia raggiunta nell’esempio"}</> },
      ]} />
      <p className="fine">
        Il rapporto W.A.I.T. 2025 osserva i medicinali autorizzati nel 2021–2024. In Italia la mediana è {medianAvailabilityDays} giorni e la media è {averageAvailabilityDays} giorni.
        {demo && " Nell’esempio il residuo si ottiene sottraendo i giorni trascorsi dalla mediana e fermandosi a zero."}
        {" "}Il riferimento storico riguarda il gruppo di medicinali osservato. <a href={sources.efpia.href}>Rapporto EFPIA</a>
      </p>
    </section>
  )
}
