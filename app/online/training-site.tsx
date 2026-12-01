"use client"

import { useRef, useState } from "react"
import { Leaf, LockKeyhole, Pill, ShieldCheck } from "lucide-react"
import { Source } from "../ui"
import styles from "./training-site.module.css"

const clues = [
  {
    label: "Bollino «Venditore verificato»",
    title: "Il Logo Comune deve essere cliccabile",
    explanation: "Qui compare un bollino generico. Sulle pagine che vendono medicinali cerca il Logo Comune con la bandiera del Paese. Apri il collegamento al registro ufficiale e confronta l’indirizzo riportato nel registro con quello che stai visitando.",
    source: "logo",
  },
  {
    label: "Pulsante «Ordina senza ricetta»",
    title: "Controlla se serve la ricetta",
    explanation: "La pagina offre un antibiotico dichiarato con obbligo di ricetta. In Italia si possono vendere online soltanto i medicinali senza obbligo di prescrizione, tramite venditori autorizzati.",
    source: "logo",
  },
  {
    label: "Promessa «Guarisce l’insonnia»",
    title: "Un integratore è un alimento",
    explanation: "Gli integratori hanno finalità nutritive o fisiologiche. Una promessa di guarigione attribuita a un integratore è un segnale da verificare. Controlla ingredienti e avvertenze e chiedi al farmacista se hai dubbi.",
    source: "integratori",
  },
] as const

export default function TrainingSite() {
  const [discovered, setDiscovered] = useState<ReadonlySet<number>>(new Set())
  const [selected, setSelected] = useState<number | null>(null)
  const firstHotspot = useRef<HTMLButtonElement>(null)
  const clue = selected === null ? null : clues[selected]

  function hotspot(index: number) {
    const found = discovered.has(index)
    return (
      <button ref={index === 0 ? firstHotspot : undefined} type="button" className={styles.hotspot} aria-pressed={selected === index}
        aria-controls="esito-indizio" aria-label={`Indizio ${index + 1} · ${clues[index].label}${found ? " · Scoperto" : ""}`}
        data-discovered={found} onClick={() => {
          setSelected(index)
          setDiscovered((previous) => new Set([...previous, index]))
        }}>
        {index + 1}
      </button>
    )
  }

  return (
    <section className="stack" aria-labelledby="training-site-title">
      <h2 id="training-site-title">Trova gli indizi nel sito</h2>
      <p>Esplora la vetrina simulata e seleziona i bollini numerati per capire cosa controllare prima di un acquisto.</p>
      <div className={styles.layout}>
        <article className={styles.window} aria-label="Vetrina online fittizia">
          <div className={styles.address}>
            <LockKeyhole aria-hidden="true" size={16} />
            <span>vetrina-prova.invalid</span>
            <span className={styles.demo}>Sito fittizio</span>
          </div>
          <header className={styles.storeHeader}>
            <h3>Vetrina dimostrativa</h3>
            <div className={styles.claim}>
              <span><ShieldCheck size={18} aria-hidden="true" />Venditore verificato</span>
              {hotspot(0)}
            </div>
          </header>
          <ul className={styles.products}>
            <li className={styles.product}>
              <div className={styles.illustration}><Pill size={40} strokeWidth={1.4} aria-hidden="true" /></div>
              <div className={styles.productBody}>
                <small>Medicinale con obbligo di ricetta</small>
                <h4>Antibiotico</h4>
                <div className={styles.claim}>
                  <span className={styles.order}>Ordina senza ricetta</span>
                  {hotspot(1)}
                </div>
              </div>
            </li>
            <li className={styles.product}>
              <div className={styles.illustration}><Leaf size={40} strokeWidth={1.4} aria-hidden="true" /></div>
              <div className={styles.productBody}>
                <small>Integratore alimentare</small>
                <h4>Integratore per il riposo</h4>
                <div className={styles.claim}>
                  <span>Guarisce l’insonnia</span>
                  {hotspot(2)}
                </div>
              </div>
            </li>
          </ul>
        </article>
        <div className={styles.feedback}>
          <p className={styles.count} role="status">{discovered.size} su {clues.length} indizi scoperti</p>
          <div id="esito-indizio" aria-live="polite" aria-atomic="true" className="stack">
            {clue ? (
              <>
                <h3>{clue.title}</h3>
                <p>{clue.explanation}</p>
                <Source id={clue.source} />
              </>
            ) : <p>Seleziona un bollino nella vetrina per leggere il primo indizio.</p>}
          </div>
          {discovered.size === clues.length && (
            <button type="button" className="button" onClick={() => {
              setDiscovered(new Set())
              setSelected(null)
              firstHotspot.current?.focus()
            }}>Ricomincia</button>
          )}
        </div>
      </div>
    </section>
  )
}
