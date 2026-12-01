import { CalendarClock } from "lucide-react"
import type { ReactNode } from "react"
import { averageAvailabilityDays, daysBetween, isActiveStudy, localDate, medianAvailabilityDays } from "@/lib/research-timeline"
import { sources } from "@/lib/sources"
import type { TrialReport } from "@/lib/trials"
import styles from "./research-timeline.module.css"

const registryDates = "https://clinicaltrials.gov/data-api/about-api/study-data-structure#PrimaryCompletionDate"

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
  if (days >= 730) return `circa ${Math.round(days / 365.25)} anni`
  const months = Math.round(days / 30.44)
  return `circa ${months} ${months === 1 ? "mese" : "mesi"}`
}

type TimelineStop = { title: string; detail: ReactNode }

function Timeline({ stops, current }: { stops: readonly TimelineStop[]; current: number }) {
  return (
    <ol className={styles.timeline} role="list">
      {stops.map(({ title, detail }, index) => (
        <li key={title} className={styles.stop}
          data-state={index < current ? "complete" : index === current ? "current" : "future"}
          aria-current={index === current ? "step" : undefined}>
          <strong>{title}</strong>
          <span>{detail}</span>
        </li>
      ))}
    </ol>
  )
}

export function ResearchTimeline({ report }: { report: TrialReport }) {
  if (!report.italy.some(isActiveStudy)) return null

  const today = localDate()
  const consulted = localDate(new Date(report.fetchedAt))
  const days = report.historyStart ? daysBetween(report.historyStart, today) : undefined
  const yearsOfResearch = days !== undefined && days >= 0 ? duration(days, report.historyStart?.length === 10) : undefined

  return (
    <section className={`card ${styles.timing}`} aria-labelledby="tempi-studio">
      <h2 id="tempi-studio"><CalendarClock aria-hidden="true" size={22} /> Cronologia della ricerca in Italia</h2>
      <p>{yearsOfResearch ? <><strong>{yearsOfResearch}</strong> dal primo studio di intervento con sede italiana documentato nel registro.</> : "Tappe documentate dagli studi con sedi italiane."}</p>
      <Timeline current={1} stops={[
        { title: "Primo studio registrato", detail: report.historyStart ? <time dateTime={report.historyStart}>{dateLabel(report.historyStart)}</time> : "Prima data di avvio non disponibile" },
        { title: "Oggi · ricerca attiva", detail: <time dateTime={today}>{dateLabel(today)}</time> },
        { title: "Prossime tappe", detail: "Le date previste sono specifiche di ciascuno studio." },
      ]} />
      <p className="fine">
        {report.live ? "Consultazione del registro del " : "Istantanea del "}
        <time dateTime={consulted}>{dateLabel(consulted)}</time>.
        {" "}La raccolta dei risultati degli studi e l’eventuale disponibilità dei medicinali seguono iter separati. <a href={registryDates}>Definizioni di ClinicalTrials.gov</a>
      </p>
    </section>
  )
}

export function AvailabilityTimeline({ demo = false, regionalStep, authorisationDate, italianDate }: {
  demo?: boolean; regionalStep?: string; authorisationDate?: string; italianDate?: string
}) {
  const start = "2026-07-01"
  const asOf = localDate()
  const elapsed = demo ? Math.max(0, daysBetween(start, asOf) ?? 0) : undefined
  const remaining = elapsed === undefined ? undefined : Math.max(0, medianAvailabilityDays - elapsed)

  return (
    <section className={`card ${styles.timing}`} aria-labelledby="tempi-accesso">
      <h2 id="tempi-accesso"><CalendarClock aria-hidden="true" size={22} /> Tempi dell’iter in Italia</h2>
      {demo && <p>Simulazione per una nuova indicazione. {regionalStep && `${regionalStep}.`}</p>}
      <Timeline current={1} stops={[
        { title: demo ? "Avvio simulato" : "Autorizzazione europea", detail: demo ? dateLabel(start) : authorisationDate ? dateLabel(authorisationDate) : "Inizio del riferimento storico" },
        { title: demo ? "Oggi · valutazione in Italia" : "Italia · determina consultata", detail: elapsed === undefined ? italianDate ? `${dateLabel(italianDate)} · classe C(nn) per la confezione citata` : "Durata variabile per indicazione" : `${duration(elapsed)} trascorsi nell’esempio` },
        { title: demo ? "Riferimento storico nazionale" : "Prossimo aggiornamento", detail: !demo ? "Data di rimborso non documentata" : <><strong>{medianAvailabilityDays} giorni</strong> di mediana{remaining === undefined ? "" : remaining > 0 ? ` · mancano ${duration(remaining)} nell’esempio` : " · soglia raggiunta nell’esempio"}</> },
      ]} />
      <p className="fine">
        Il rapporto W.A.I.T. 2025 osserva i medicinali autorizzati nel 2021–2024. In Italia la mediana è {medianAvailabilityDays} giorni e la media è {averageAvailabilityDays} giorni.
        {demo && " Nell’esempio il residuo si ottiene sottraendo i giorni trascorsi dalla mediana e fermandosi a zero."}
        {" "}Il riferimento storico riguarda il gruppo di medicinali osservato. <a href={sources.efpia.href}>Rapporto EFPIA</a>
      </p>
    </section>
  )
}
