"use client"

import { useEffect, useRef, useState, type RefObject, type CSSProperties } from "react"
import { BadgeCheck, CircleCheck, CircleHelp, RotateCcw, ScanSearch } from "lucide-react"
import { checkAd } from "@/lib/ad-check"
import { quiz, type QuizItem } from "@/lib/content"
import { fragmentSpans, maxPoints, scoreAd } from "@/lib/quiz-game"
import { FiloProgress } from "../filo-progress"
import { useApp } from "../providers"
import { Source } from "../ui"
import TrainingSite from "./training-site"
import styles from "./training-site.module.css"

const maximum = maxPoints(quiz)
const noSelection: ReadonlySet<number> = new Set()

const productLabels = { incerto: "Categoria da verificare", medicinale: "Medicinale", integratore: "Integratore alimentare" } as const

const fragmentStates = {
  trovato: { label: "Trovato", icon: CircleCheck },
  sfuggito: { label: "Sfuggito", icon: ScanSearch },
  "in-piu": { label: "Tocco in più", icon: CircleHelp },
} as const

function AdFragments({ item, selected, revealed, onSelect }: {
  item: QuizItem
  selected: ReadonlySet<number>
  revealed: boolean
  onSelect: (index: number) => void
}) {
  const signals = fragmentSpans(item)
  return (
    <article className="ad" aria-label={`Annuncio simulato: ${item.channel}`}>
      <span className="ad-channel">{item.channel} · {productLabels[item.kind]}</span>
      <div className="game-fragments" role="group" aria-label="Frammenti dell’annuncio">
        {item.fragments.map((text, index) => {
          const chosen = selected.has(index)
          if (!revealed) {
            return <button className="frag" key={index} type="button" aria-pressed={chosen}
              onClick={() => onSelect(index)}>{text.trim()}</button>
          }
          const state = signals[index].length ? (chosen ? "trovato" : "sfuggito") : chosen ? "in-piu" : "neutro"
          const marker = state === "neutro" ? undefined : fragmentStates[state]
          const Icon = marker?.icon
          return (
            <span className="frag" key={index} data-state={state}>
              {Icon && marker && <span className="frag-state"><Icon size={16} aria-hidden="true" />{marker.label}</span>}
              {text.trim()}
            </span>
          )
        })}
      </div>
    </article>
  )
}

function AdReveal({ item, selected, heading, next, isLast }: {
  item: QuizItem
  selected: ReadonlySet<number>
  heading: RefObject<HTMLHeadingElement | null>
  next: () => void
  isLast: boolean
}) {
  const { found, missed, extra, recognized } = scoreAd(item, selected)
  const { signals } = checkAd(item.text, item.kind)
  const title = signals.length
    ? `${found.length} su ${signals.length} ${signals.length === 1 ? "segnale" : "segnali"}`
    : "Nessun segnale riconosciuto in questo esempio"
  return (
    <section className="result" data-tone={recognized ? "ok" : "info"}>
      <h3 ref={heading} tabIndex={-1}>{title}</h3>
      {missed.length > 0 && <p>{missed.length === 1 ? "Un segnale ti è sfuggito." : `${missed.length} segnali ti sono sfuggiti.`}</p>}
      <p>{item.lesson}</p>
      {extra.length > 0 && (
        <ul className="stack">
          {extra.map((index) => <li key={index}><strong>«{item.fragments[index].trim()}»</strong> {item.fragmentNotes?.[index] ?? "Non è tra i segnali che riconosciamo qui."}</li>)}
        </ul>
      )}
      {signals.length > 0 && (
        <ul className="signals">
          {signals.map((signal, index) => (
            <li key={signal.id} data-level={signal.level} style={{ "--i": index } as CSSProperties}>
              <strong>{signal.title}</strong>
              <p>Livello {signal.level} · {found.includes(signal.id) ? "Trovato" : "Sfuggito"}</p>
              <span className="quote">«{signal.match}»</span>
              <p>{signal.why}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="sources">
        <p className="sources-title">Fonti dei dati</p>
        <Source id="fakes" /><Source id={item.kind === "integratore" ? "integratori" : "logo"} />
      </div>
      <button type="button" className="button primary" onClick={next}>{isLast ? "Vedi il risultato" : "Prossimo annuncio"}</button>
    </section>
  )
}

function AdTraining() {
  const { track, progress } = useApp()
  const saved = progress.quiz && progress.quiz.answered < quiz.length ? progress.quiz : undefined
  const [index, setIndex] = useState(saved?.answered ?? 0)
  const [score, setScore] = useState(saved?.score ?? 0)
  const [points, setPoints] = useState(saved?.points ?? 0)
  const [selected, setSelected] = useState<ReadonlySet<number>>(noSelection)
  const [revealed, setRevealed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusOnUpdate = useRef(false)
  const item = quiz[index]
  const preview = !revealed && item && selected.size ? scoreAd(item, selected).points : 0

  useEffect(() => {
    if (!focusOnUpdate.current) return
    focusOnUpdate.current = false
    heading.current?.focus()
  }, [revealed, index])

  function submit(chosen: ReadonlySet<number>) {
    const result = scoreAd(item, chosen)
    const nextScore = score + Number(result.recognized)
    const nextPoints = points + result.points
    focusOnUpdate.current = true
    setSelected(chosen)
    setRevealed(true)
    setScore(nextScore)
    setPoints(nextPoints)
    track({ quiz: { answered: index + 1, score: nextScore, points: nextPoints, total: quiz.length, maxPoints: maximum } })
  }

  function next() {
    focusOnUpdate.current = true
    setIndex(index + 1)
    setSelected(noSelection)
    setRevealed(false)
  }

  function restart() {
    focusOnUpdate.current = true
    setIndex(0)
    setScore(0)
    setPoints(0)
    track({ quiz: { answered: 0, score: 0, points: 0, total: quiz.length, maxPoints: maximum } })
  }

  function select(index: number) {
    setSelected((current) => {
      const updated = new Set(current)
      if (updated.has(index)) updated.delete(index)
      else updated.add(index)
      return updated
    })
  }

  if (!item) {
    return (
      <section className="result" data-tone={score === quiz.length ? "ok" : "info"}>
        <h2 ref={heading} tabIndex={-1}><BadgeCheck aria-hidden="true" size={28} />Hai riconosciuto {score} annunci su {quiz.length}</h2>
        <FiloProgress points={points} max={maximum} />
        {points === maximum && <p>Il filo è chiuso. Hai riconosciuto tutti i segnali.</p>}
        <button type="button" className="button primary" onClick={restart}><RotateCcw aria-hidden="true" size={20} />Ricomincia</button>
      </section>
    )
  }

  return (
    <section className="stack" aria-label="Smaschera l’annuncio">
      <h2>Smaschera l’annuncio</h2>
      <div className="row-between">
        <h3 className="quiz-count" ref={revealed ? undefined : heading} tabIndex={-1}>Annuncio {index + 1} di {quiz.length} · simulato</h3>
        <FiloProgress points={points + preview} max={maximum} />
      </div>
      {!revealed && <p>Seleziona le parti dell’annuncio che ti sembra utile verificare.</p>}
      <AdFragments item={item} selected={selected} revealed={revealed} onSelect={select} />
      {revealed ? <AdReveal item={item} selected={selected} heading={heading} next={next} isLast={index + 1 === quiz.length} /> : (
        <div className="row wrap">
          <button type="button" className="button primary" disabled={!selected.size} onClick={() => submit(selected)}>Ho finito</button>
          <button type="button" className="button" onClick={() => submit(noSelection)}>Non vedo segnali</button>
        </div>
      )}
    </section>
  )
}

export default function Training() {
  return (
    <div className="stack">
      <TrainingSite />
      <details className={styles.quiz}>
        <summary>Allenati anche sugli annunci</summary>
        <AdTraining />
      </details>
    </div>
  )
}
