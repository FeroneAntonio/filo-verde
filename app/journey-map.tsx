"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { consulted, sources, type SourceId } from "@/lib/sources"

/** Tappe del percorso di un medicinale. x e y sono coordinate nel riquadro 1000 × 400 della mappa. */
type Stop = { id: string; label: string; who: string; text: string; x: number; y: number; source?: SourceId; branch?: boolean }

const stops: Stop[] = [
  { id: "ricerca", label: "Ricerca clinica", who: "Centri di ricerca", x: 90, y: 270, source: "ctgov",
    text: "Il medicinale viene provato in fasi successive su persone volontarie. Gli studi sono pubblici nei registri." },
  { id: "ema", label: "Valutazione EMA", who: "Agenzia europea per i medicinali", x: 255, y: 110, source: "ema",
    text: "Gli esperti europei valutano qualità, sicurezza ed efficacia e danno un parere." },
  { id: "ue", label: "Autorizzazione UE", who: "Commissione europea", x: 420, y: 240, source: "ema",
    text: "Dopo il parere, la Commissione europea autorizza il medicinale in tutti i Paesi dell’Unione." },
  { id: "aifa", label: "Prezzo e rimborso", who: "AIFA", x: 590, y: 100, source: "efpia",
    text: "In Italia AIFA decide se e come il medicinale è a carico del Servizio sanitario. Per i medicinali autorizzati nel 2021–2024, il tempo mediano dall’autorizzazione europea alla disponibilità in Italia è stato di 393 giorni." },
  { id: "regione", label: "Regione e ospedale", who: "Servizio sanitario regionale", x: 755, y: 245, source: "aifa",
    text: "Regioni e ospedali organizzano dove e come averlo: centri, farmacie ospedaliere, piani terapeutici." },
  { id: "visita", label: "La tua visita", who: "Il tuo medico", x: 910, y: 120,
    text: "Lo specialista valuta il tuo caso. Porta la scheda di Filo Verde con le domande e le fonti da rivedere insieme." },
  { id: "precoce", label: "Accesso precoce", who: "Medico, struttura e AIFA", x: 505, y: 345, source: "early", branch: true,
    text: "Durante l’attesa esistono canali legali che solo il medico può attivare: Legge 648/1996, uso compassionevole, Fondo AIFA 5%." },
]

/** Curva morbida che passa per ogni tappa, con tangenti orizzontali. */
function curve(points: Stop[]) {
  return points.map((point, index) => {
    if (index === 0) return `M${point.x} ${point.y}`
    const previous = points[index - 1]
    const middle = (previous.x + point.x) / 2
    return `C${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`
  }).join(" ")
}

const find = (id: string) => stops.find((stop) => stop.id === id)!
const mainPath = curve(stops.filter((stop) => !stop.branch))
const branchPath = curve([find("ema"), find("precoce"), find("regione")])
// Percorso alternativo: dalla valutazione europea si passa per l'accesso precoce e si torna in regione.
const earlyPath = curve(["ricerca", "ema", "precoce", "regione", "visita"].map(find))

export default function JourneyMap() {
  const [active, setActive] = useState(0)
  const [touched, setTouched] = useState(false)
  const [motion, setMotion] = useState(false)
  const pill = useRef<SVGAnimateMotionElement>(null)

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: no-preference)")
    const update = () => setMotion(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  // Finché nessuno interagisce, le tappe si accendono una dopo l'altra.
  useEffect(() => {
    if (!motion || touched) return
    const timer = setInterval(() => setActive((index) => (index + 1) % stops.length), 4000)
    return () => clearInterval(timer)
  }, [motion, touched])

  const stop = stops[active]
  const early = Boolean(stop.branch)

  // Quando cambia il percorso, la pillola riparte dalla prima tappa.
  useEffect(() => { pill.current?.beginElement() }, [early, motion])

  let number = 0
  return (
    <div className="route-map" onPointerEnter={() => setTouched(true)} onFocus={() => setTouched(true)}>
      <div className="route-canvas">
        <svg viewBox="0 0 1000 400" aria-hidden="true" focusable="false">
          <path className="route-track" d={mainPath} />
          <path className={early ? "route-line is-dimmed" : "route-line"} d={mainPath} pathLength={1} />
          <path className="route-branch" d={branchPath} />
          {early && <path className="route-early" d={earlyPath} pathLength={1} />}
          {motion && (
            <g className="route-capsule" key={early ? "precoce" : "principale"}>
              <rect x="-15" y="-7.5" width="30" height="15" rx="7.5" className={early ? "capsule-white is-early" : "capsule-white"} />
              <path d="M0 -7.5 H7.5 A7.5 7.5 0 0 1 7.5 7.5 H0 Z" className="capsule-lime" />
              <animateMotion ref={pill} begin="indefinite" dur={early ? "9s" : "12s"} repeatCount="indefinite"
                rotate="auto" path={early ? earlyPath : mainPath} />
            </g>
          )}
        </svg>
        <ol className="route-stops" aria-label="Le tappe del percorso di un medicinale">
          {stops.map((item, index) => {
            if (!item.branch) number += 1
            return (
              <li key={item.id} className={item.branch ? "route-stop is-branch" : "route-stop"}
                style={{ "--x": `${item.x / 10}%`, "--y": `${item.y / 4}%`, "--i": index } as CSSProperties}>
                <button type="button" aria-pressed={active === index} aria-controls="percorso-dettaglio"
                  onClick={() => { setTouched(true); setActive(index) }}>
                  <span className="route-dot" aria-hidden="true" />
                  <span className="route-label">
                    <span className="route-number" aria-hidden="true">{item.branch ? "↘" : String(number).padStart(2, "0")}</span>
                    {item.label}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div id="percorso-dettaglio" className="route-panel" aria-live={touched ? "polite" : "off"}>
        <div className="route-panel-inner" key={stop.id}>
          <p className="route-who">{stop.who}</p>
          <h3>{stop.label}</h3>
          <p>{stop.text}</p>
          {stop.source ? (
            <a className="route-source" href={sources[stop.source].href} target="_blank" rel="noopener noreferrer">
              Fonte: {sources[stop.source].name} · consultata il {consulted}<ArrowUpRight aria-hidden="true" size={18} />
            </a>
          ) : (
            <Link className="route-source" href="/scheda">Prepara la scheda per la visita<ArrowRight aria-hidden="true" size={18} /></Link>
          )}
        </div>
        <div className="route-progress" aria-hidden="true">
          {stops.map((item, index) => <span key={item.id} data-on={index === active ? "" : undefined} />)}
        </div>
      </div>
    </div>
  )
}
