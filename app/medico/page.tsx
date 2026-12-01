"use client"

import { useState, type CSSProperties } from "react"
import { Check, ClipboardCheck, FileText, HeartHandshake, Landmark, Phone, Play, Printer, Scale } from "lucide-react"
import { channels } from "@/lib/content"
import { Source } from "../ui"
import { useApp } from "../providers"
import { PageHead } from "../page-head"

const icons = { l648: Scale, compassionevole: HeartHandshake, fondo5: Landmark } as const

export default function Doctor() {
  const [open, setOpen] = useState<string | null>(null)
  const [done, setDone] = useState<Record<string, boolean[]>>({})
  const { track } = useApp()
  const channel = channels.find((c) => c.id === open)
  return (
    <div className="shell page">
      <PageHead current="Accesso precoce" title={<>Accesso precoce, <em>passo per passo.</em></>}
        lead="Spesso l’accesso precoce non parte perché la procedura è dispersa. Qui trovi i tre canali legali con passaggi da spuntare, documenti e contatti. La valutazione clinica resta tua." />

      <section className="card" aria-labelledby="titolo-vista-specialistica">
        <h2 id="titolo-vista-specialistica">Come saranno organizzati gli accessi</h2>
        <p>La vista pubblica offre a pazienti e caregiver spiegazioni, riferimenti ai registri e indicazioni sui servizi. La vista specialistica è pensata per medici e operatori sanitari autorizzati, con procedure, documentazione e maggiori dettagli sugli studi clinici.</p>
        <p>Qui entri con un accesso simulato. In un servizio reale l’accesso passerebbe dalla verifica sull’albo professionale e dall’identità digitale, e i dati e le funzioni di ciascun ruolo seguirebbero la normativa vigente.</p>
      </section>

      <ul className="channel-grid">
        {channels.map((c, i) => {
          const Icon = icons[c.id as keyof typeof icons]
          const items = [...c.steps, ...c.documents]
          const progress = (done[c.id] ?? []).filter(Boolean).length
          return (
            <li key={c.id} className="channel" data-open={open === c.id || undefined} style={{ "--i": i } as CSSProperties}>
              <span className="tile-icon" aria-hidden="true"><Icon size={26} strokeWidth={1.7} /></span>
              <h2>{c.title}</h2>
              <p className="fine">{c.law}</p>
              <p>{c.when}</p>
              <button type="button" className="button primary" onClick={() => setOpen(c.id)}><Play aria-hidden="true" size={18} />{progress ? `Riprendi · ${progress}/${items.length}` : "Avvia la checklist"}</button>
            </li>
          )
        })}
      </ul>

      {channel && (() => {
        const items = [...channel.steps, ...channel.documents]
        const state = done[channel.id] ?? items.map(() => false)
        const count = state.filter(Boolean).length
        const toggle = (i: number) => {
          const next = state.map((v, k) => (k === i ? !v : v))
          setDone({ ...done, [channel.id]: next })
          track({ checklist: { id: channel.id, title: channel.title, done: next.filter(Boolean).length, total: items.length } })
        }
        return (
          <section className="card case" aria-labelledby="titolo-pratica">
            <div className="row-between">
              <h2 id="titolo-pratica">{channel.title}: la tua checklist</h2>
              <button type="button" className="button" onClick={() => window.print()}><Printer aria-hidden="true" size={18} />Stampa</button>
            </div>
            <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={count} aria-label="Avanzamento"><span style={{ "--p": count / items.length } as CSSProperties} /></div>
            <p className="fine">{count} di {items.length} completati{count === items.length ? " · Checklist completata" : ""}</p>
            <div className="case-grid">
              <div>
                <h3><ClipboardCheck aria-hidden="true" size={20} />Passaggi</h3>
                <ul className="checks">{channel.steps.map((s, i) => <Item key={s} text={s} on={state[i]} onToggle={() => toggle(i)} />)}</ul>
              </div>
              <div>
                <h3><FileText aria-hidden="true" size={20} />Documenti</h3>
                <ul className="checks">{channel.documents.map((d, j) => <Item key={d} text={d} on={state[channel.steps.length + j]} onToggle={() => toggle(channel.steps.length + j)} />)}</ul>
                <h3><Phone aria-hidden="true" size={20} />Chi contattare</h3>
                <ul className="plain-list">{channel.contacts.map((c) => <li key={c}>{c}</li>)}</ul>
                <Source id={channel.source} />
              </div>
            </div>
          </section>
        )
      })()}
      <p className="notice">Procedure sintetiche a scopo informativo: fa fede il testo AIFA vigente. Filo Verde non suggerisce terapie.</p>
    </div>
  )
}

function Item({ text, on, onToggle }: { text: string; on: boolean; onToggle: () => void }) {
  return (
    <li>
      <label className="check" data-done={on || undefined}>
        <input type="checkbox" checked={on} onChange={onToggle} />
        <span className="check-box" aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
        <span>{text}</span>
      </label>
    </li>
  )
}
