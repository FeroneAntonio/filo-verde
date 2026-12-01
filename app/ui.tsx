"use client"

import Link from "next/link"
import { useEffect, useId, useState } from "react"
import { ArrowUpRight, BookOpen, Check, ClipboardList, MessageCirclePlus, Square, Volume2 } from "lucide-react"
import { glossary } from "@/lib/content"
import { consulted, sources, type SourceId } from "@/lib/sources"
import { useApp, type SheetItem } from "./providers"

/** Legge ad alta voce usando una voce italiana disponibile sul dispositivo. */
export function Listen({ text, label = "Ascolta" }: { text: string; label?: string }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => {
    if (!("speechSynthesis" in window)) return
    const synth = window.speechSynthesis
    function updateVoice() {
      const italianVoice = synth.getVoices().find((item) => item.localService && /^it(?:[-_]|$)/iu.test(item.lang))
      setVoice(italianVoice ?? null)
    }
    updateVoice()
    synth.addEventListener("voiceschanged", updateVoice)
    return () => synth.removeEventListener("voiceschanged", updateVoice)
  }, [])
  useEffect(() => () => { if (speaking) window.speechSynthesis.cancel() }, [speaking])
  if (!voice) return null
  function toggle() {
    if (!voice) return
    const synth = window.speechSynthesis
    if (speaking) { synth.cancel(); setSpeaking(false); return }
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = voice.lang
    u.rate = 0.95
    u.voice = voice
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth.speak(u)
  }
  return (
    <button type="button" className="listen" onClick={toggle} aria-pressed={speaking}>
      {speaking ? <Square aria-hidden="true" size={16} /> : <Volume2 aria-hidden="true" size={18} />}
      {speaking ? "Ferma" : label}
    </button>
  )
}

/** Parola difficile con spiegazione semplice, apribile con un tocco. */
export function Term({ name, children }: { name: keyof typeof glossary | string; children?: React.ReactNode }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const text = glossary[name]
  if (!text) return <>{children ?? name}</>
  return (
    <span className="term">
      <button type="button" className="term-word" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {children ?? name}<BookOpen aria-hidden="true" size={14} />
      </button>
      {open && <span id={id} className="term-text" role="note">{text}</span>}
    </span>
  )
}

export function Source({ id }: { id: SourceId }) {
  return (
    <span className="source">
      <a href={sources[id].href} target="_blank" rel="noopener noreferrer">{sources[id].name}<ArrowUpRight aria-hidden="true" size={15} /></a>
      <small>Consultata il {consulted}</small>
    </span>
  )
}

/** Aggiunge o toglie una domanda dalla scheda per la visita. */
export function Ask({ item, label = "Chiedi al medico" }: { item: SheetItem; label?: string }) {
  const { inSheet, toggleSheet } = useApp()
  const active = inSheet(item.id)
  return (
    <button type="button" className="ask" aria-pressed={active} onClick={() => toggleSheet(item)}>
      {active ? <><Check aria-hidden="true" size={18} strokeWidth={2.6} />Nella tua scheda</> : <><MessageCirclePlus aria-hidden="true" size={18} />{label}</>}
    </button>
  )
}

/** Riquadro laterale con il numero di domande nella scheda per la visita. */
export function SheetBar() {
  const { sheet } = useApp()
  const count = sheet.length
  return (
    <section className="sheet-bar" aria-labelledby="titolo-scheda-laterale">
      <h2 id="titolo-scheda-laterale" className="aside-title sheet-count"><ClipboardList aria-hidden="true" size={22} />La tua scheda per il medico</h2>
      <p><strong>{count === 0 ? "Nessuna domanda scelta" : `${count} ${count === 1 ? "domanda pronta" : "domande pronte"}`}</strong>
        <span>Tocca «Chiedi al medico» su ciò che ti interessa: la domanda finisce qui, pronta da stampare.</span></p>
      <Link className="button primary" href="/scheda">Apri la scheda</Link>
    </section>
  )
}

/** Elenco di fonti con titolo, sempre uguale in tutte le pagine. */
export function Sources({ children }: { children: React.ReactNode }) {
  return <div className="sources"><p className="sources-title">Fonti dei dati</p>{children}</div>
}
