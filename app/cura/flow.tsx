"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import {
  ArrowLeft, Brain, Building2, CalendarPlus, Check, Clock, ExternalLink, FileText, Globe2, Hourglass, Landmark,
  LoaderCircle, MapPin, Microscope, Route, Wind, Droplet, Luggage,
} from "lucide-react"
import { conditions, cityInRegion, regions, type Condition, type Region } from "@/lib/conditions"
import { reminderKinds, travelDocuments, travelSteps } from "@/lib/content"
import { buildIcs, isValidDate } from "@/lib/calendar"
import { phaseInfo, topPhase, type Study, type TrialReport } from "@/lib/trials"
import { Ask, Listen, SheetBar, Source, Term } from "../ui"
import { useApp } from "../providers"

type Tab = "studi" | "tappe" | "viaggio"
const areaIcon = { polmoni: Wind, nervi: Brain, metabolismo: Droplet } as const

export default function CureFlow() {
  const [condition, setCondition] = useState<Condition | null>(null)
  const [region, setRegion] = useState<Region | "">("")
  const [tab, setTab] = useState<Tab>("studi")
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { if (condition) { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: "start", behavior: "smooth" }) } }, [condition])

  if (!condition) {
    return (
      <div className="shell page">
        <p className="kicker">Arrivare alla cura · passo 1 di 2</p>
        <h1>Di quale patologia vuoi sapere?</h1>
        <p className="lead">Tocca una patologia. Non ti chiediamo nome, età né dati sulla tua salute.</p>
        <label className="region-field">
          <span><MapPin aria-hidden="true" size={18} />In quale regione vivi? <small>(facoltativo, per i centri vicini)</small></span>
          <select value={region} onChange={(e) => setRegion(e.target.value as Region | "")}>
            <option value="">Preferisco non dirlo</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <ul className="tiles" aria-label="Patologie">
          {conditions.map((c, i) => {
            const Icon = areaIcon[c.area]
            return (
              <li key={c.id} style={{ "--i": i } as CSSProperties}>
                <button type="button" className="tile" onClick={() => { setCondition(c); setTab("studi") }}>
                  <span className="tile-icon" aria-hidden="true"><Icon size={28} strokeWidth={1.7} /></span>
                  <strong>{c.name}</strong>
                  <span>{c.plain}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="fine">Elenco dimostrativo. Il sistema funziona con qualsiasi patologia presente nei registri pubblici.</p>
      </div>
    )
  }

  const Icon = areaIcon[condition.area]
  return (
    <div className="shell page">
      <button type="button" className="back" onClick={() => setCondition(null)}><ArrowLeft aria-hidden="true" size={18} />Cambia patologia</button>
      <div className="result-title">
        <span className="tile-icon big" aria-hidden="true"><Icon size={32} strokeWidth={1.7} /></span>
        <div>
          <p className="kicker">Arrivare alla cura · passo 2 di 2{region ? ` · ${region}` : ""}</p>
          <h1 ref={heading} tabIndex={-1}>{condition.name}</h1>
          <p className="lead">{condition.plain}</p>
          <Listen text={`${condition.name}. ${condition.plain}`} />
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Sezioni">
        {([["studi", Microscope, "Studi aperti"], ["tappe", Route, "Le tappe di una cura"], ["viaggio", Luggage, "Curarsi lontano da casa"]] as const).map(([id, TabIcon, label]) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} onClick={() => setTab(id)}>
            <TabIcon aria-hidden="true" size={20} />{label}
          </button>
        ))}
      </div>

      <div className="tab-panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} key={tab}>
        {tab === "studi" && <Trials condition={condition} region={region} />}
        {tab === "tappe" && <Journey condition={condition} />}
        {tab === "viaggio" && <Travel condition={condition} />}
      </div>

      <SheetBar />
    </div>
  )
}

function Trials({ condition, region }: { condition: Condition; region: Region | "" }) {
  const [report, setReport] = useState<TrialReport | null>(null)
  const [error, setError] = useState(false)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let alive = true
    setReport(null); setError(false)
    fetch(`/api/studi?id=${encodeURIComponent(condition.id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: TrialReport) => { if (alive) setReport(data) })
      .catch(() => { if (alive) setError(true) })
    return () => { alive = false }
  }, [condition.id])

  if (error) return <p className="notice">Il registro degli studi non risponde. Puoi consultarlo direttamente: <Source id="ctgov" /></p>
  if (!report) return <p className="loading"><LoaderCircle className="spin" aria-hidden="true" size={22} />Sto leggendo il registro pubblico degli studi…</p>

  const studies = report.italy
  const near = region ? studies.filter((s) => s.centres.some((c) => cityInRegion(c.city, region))) : []
  const byPhase = (a: Study, b: Study) => phaseInfo[topPhase(b)].step - phaseInfo[topPhase(a)].step
  const sorted = region ? [...[...near].sort(byPhase), ...studies.filter((s) => !near.includes(s)).sort(byPhase)] : [...studies].sort(byPhase)
  const shown = all ? sorted : sorted.slice(0, 6)
  const max = Math.max(report.italyTotal, ...report.europe.map((e) => e.total), 1)
  const date = new Date(report.fetchedAt).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })
  const summary = `In Italia ci sono ${report.italyTotal} studi in reclutamento per ${condition.name}${region ? `, ${near.length} con un centro in ${region}` : ""}.`

  return (
    <div className="stack">
      <p className={report.live ? "data-badge is-live" : "data-badge"}>
        <span aria-hidden="true" />{report.live ? "Dati in tempo reale" : `Dati salvati il ${date}`} da ClinicalTrials.gov, registro pubblico degli studi clinici
      </p>

      <div className="summary">
        <p className="summary-main"><strong>{report.italyTotal}</strong><span>studi <Term name="In reclutamento">in reclutamento</Term> in Italia</span></p>
        {region && <p className="summary-main"><strong>{near.length}</strong><span>con un centro in {region}</span></p>}
        <Listen text={summary} />
      </div>

      <section aria-labelledby="titolo-europa" className="card">
        <h2 id="titolo-europa"><Globe2 aria-hidden="true" size={22} />Italia ed Europa a confronto</h2>
        <ul className="bars">
          {[{ italian: "Italia", total: report.italyTotal }, ...report.europe].map((row, i) => (
            <li key={row.italian} className={row.italian === "Italia" ? "is-italy" : undefined} style={{ "--p": row.total / max, "--i": i } as CSSProperties}>
              <span className="bar-label">{row.italian}</span>
              <span className="bar-track" aria-hidden="true"><span /></span>
              <span className="bar-value">{row.total} studi</span>
            </li>
          ))}
        </ul>
        <p className="fine">Studi in reclutamento con almeno un centro nel paese. Uno studio può avere centri in più paesi.</p>
      </section>

      <h2 className="section-h">Gli studi, in parole semplici</h2>
      <p className="hint">Partecipare a uno studio non dipende da te né da noi: lo valuta il centro con il tuo medico. Tocca «Chiedi al medico» per portare la domanda alla visita.</p>
      <ul className="studies">
        {shown.map((study, i) => <StudyCard key={study.id} study={study} region={region} index={i} />)}
      </ul>
      {!all && sorted.length > 6 && <button type="button" className="button" onClick={() => setAll(true)}>Mostra tutti i {sorted.length} studi</button>}
      <div className="sources"><Source id="ctgov" /><Source id="ctis" /><Source id="ricerca" /></div>
    </div>
  )
}

function StudyCard({ study, region, index }: { study: Study; region: Region | ""; index: number }) {
  const phase = phaseInfo[topPhase(study)]
  const centres = region ? [...study.centres].sort((a, b) => Number(cityInRegion(b.city, region)) - Number(cityInRegion(a.city, region))) : study.centres
  const first = centres[0]
  const local = region && first && cityInRegion(first.city, region)
  return (
    <li className="study" style={{ "--i": index } as CSSProperties}>
      <div className="study-head">
        <span className="phase" data-step={phase.step}>{phase.label}</span>
        {local && <span className="near"><MapPin aria-hidden="true" size={14} />Nella tua regione</span>}
      </div>
      <p className="study-plain">{phase.plain}</p>
      <p className="study-where"><Building2 aria-hidden="true" size={18} /><span><strong>{first.facility}</strong>, {first.city}{centres.length === 2 ? " e un altro centro in Italia" : centres.length > 2 ? ` e altri ${centres.length - 1} centri in Italia` : ""}</span></p>
      <div className="study-actions">
        <Ask item={{ id: `studio-${study.id}`, label: `Studio ${study.id} · ${phase.label}`, question: `Lo studio ${study.id} (${phase.label}) presso ${first.facility}, ${first.city}, può essere adatto alla mia situazione? Chi può verificarlo con il centro?` }} />
        <a className="link" href={`https://clinicaltrials.gov/study/${study.id}`} target="_blank" rel="noopener noreferrer">Scheda ufficiale {study.id}<ExternalLink aria-hidden="true" size={15} /></a>
      </div>
    </li>
  )
}

const stages = [
  { icon: Microscope, title: "Ricerca clinica", text: "Il medicinale viene provato in fasi successive su persone volontarie. Possono servire anni." },
  { icon: Landmark, title: "Valutazione europea", text: "L’agenzia europea EMA controlla sicurezza ed efficacia. Poi la Commissione europea autorizza il medicinale." },
  { icon: Hourglass, title: "Decisione italiana", text: "AIFA decide se e come il medicinale è a carico del Servizio Sanitario Nazionale. In media passano 393 giorni dall’ok europeo." },
  { icon: MapPin, title: "La tua regione", text: "Ognuna delle 21 sanità regionali organizza dove e come averlo: centri, farmacie ospedaliere, piani terapeutici." },
  { icon: Check, title: "La tua visita", text: "Lo specialista valuta il tuo caso. Durante l’attesa esistono canali legali di accesso anticipato che solo il medico può attivare." },
]

function Journey({ condition }: { condition: Condition }) {
  const all = stages.map((s) => `${s.title}. ${s.text}`).join(" ")
  return (
    <div className="stack">
      <div className="row-between"><h2 className="section-h">Come una nuova cura arriva fino a te</h2><Listen text={all} label="Ascolta tutte le tappe" /></div>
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
      <div className="sources"><Source id="ema" /><Source id="aifa" /><Source id="efpia" /><Source id="early" /></div>
    </div>
  )
}

function Travel({ condition }: { condition: Condition }) {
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

      <ul className="info-cards">
        {travelSteps.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.plain}</p><Listen text={`${s.title}. ${s.plain}`} /></li>)}
      </ul>
      <Ask item={{ id: `viaggio-${condition.id}`, label: "Curarmi fuori regione", question: "Se devo curarmi fuori regione o all’estero, quali autorizzazioni e rimborsi posso chiedere alla mia ASL?" }} />
      <div className="sources"><Source id="team" /></div>
    </div>
  )
}
