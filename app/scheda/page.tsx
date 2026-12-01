"use client"

import Link from "next/link"
import { ArrowLeft, FileDown, LoaderCircle, Trash2 } from "lucide-react"
import { useState, type FormEvent } from "react"
import { consulted } from "@/lib/sources"
import { Logo } from "../logo"
import { useApp } from "../providers"
import { PageHead } from "../page-head"

const base = [
  "Quali documenti devo preparare per la prossima visita?",
  "A chi posso rivolgermi se ho dubbi tra una visita e l’altra?",
]
const personalQuestionLabel = "Domanda personale"

export default function Sheet() {
  const { sheet, toggleSheet, removeSheet, profile, notify } = useApp()
  const [busy, setBusy] = useState(false)
  const [question, setQuestion] = useState("")

  function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = question.trim()
    if (!text) return
    toggleSheet({ id: `domanda-${crypto.randomUUID()}`, label: personalQuestionLabel, question: text })
    setQuestion("")
  }

  // PDF pronto per il medico, generato nel browser: argomenti, domande con spazio per le risposte, studi citati.
  async function downloadPdf() {
    setBusy(true)
    try {
      const { buildVisitPdf } = await import("@/lib/visit-pdf")
      const studies = sheet.filter((item) => item.id.startsWith("studio-"))
        .map((item) => ({ id: item.id.slice("studio-".length), phase: item.label.split(" · ")[1] ?? "fase non indicata" }))
      const topics = [...new Set(sheet
        .filter((item) => !item.id.startsWith("studio-") && !item.id.startsWith("domanda-"))
        .map((item) => item.label))]
      const bytes = await buildVisitPdf({
        patient: profile?.kind === "cittadino" ? { name: profile.name, place: `${profile.city}, ${profile.region}` } : undefined,
        topics,
        questions: [
          ...sheet.map((item) => ({ question: item.question, context: item.label })),
          ...base.map((question) => ({ question, context: "Domanda di base" })),
        ],
        studies,
        consulted,
        createdAt: new Date(),
      })
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }))
      const link = document.createElement("a")
      link.href = url
      link.download = `filo-verde-scheda-visita-${new Date().toISOString().slice(0, 10)}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      notify("PDF pronto: lo trovi tra i download")
    } catch {
      notify("Non è stato possibile creare il PDF. Riprova.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="shell page">
      <div className="print-hide"><PageHead current="La tua scheda per il medico" title="La tua scheda per il medico"
        lead="Le domande che hai scelto diventano un PDF ordinato da portare al medico, con lo spazio per le risposte. Si crea su questo dispositivo e non viene inviato." /></div>
      <div className="print-hide row-between">
        <Link className="back" href="/cura"><ArrowLeft aria-hidden="true" size={18} />Aggiungi altre domande</Link>
        <button type="button" className="button primary" onClick={downloadPdf} disabled={busy}>{busy ? <LoaderCircle className="spin" aria-hidden="true" size={20} /> : <FileDown aria-hidden="true" size={20} />}Scarica il PDF per il medico</button>
      </div>
      <form className="card print-hide" onSubmit={addQuestion}>
        <label className="field">
          Scrivi una domanda per il medico
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={2} maxLength={240} />
        </label>
        <div><button type="submit" className="button" disabled={!question.trim()}>Aggiungi alla scheda</button></div>
      </form>
      <article className="sheet">
        <header className="sheet-head"><span><Logo size={24} tone="white" />Filo Verde</span><span>Scheda per il medico</span></header>
        <div className="sheet-body">
          <h2>Domande da fare alla prossima visita</h2>
          {sheet.length === 0 && <p className="hint print-hide">Puoi scrivere una domanda qui sopra o aggiungerla dal «Percorso di cura» con «Chiedi al medico».</p>}
          <ol className="questions">
            {sheet.map((s) => (
              <li key={s.id}><span>{s.question}<small>{s.label}</small></span>
                <button type="button" className="remove print-hide" onClick={() => removeSheet(s.id)} aria-label={`Rimuovi la domanda «${s.question}»`}><Trash2 aria-hidden="true" size={18} /></button>
              </li>
            ))}
            {base.map((q) => <li key={q}><span>{q}<small>Domanda di base</small></span></li>)}
          </ol>
          <p className="fine">Fonti consultate il {consulted}.</p>
          <p className="fine print-hide">Le domande restano in memoria in questa scheda del browser. Scarica il PDF per conservarle.</p>
        </div>
      </article>
    </div>
  )
}
