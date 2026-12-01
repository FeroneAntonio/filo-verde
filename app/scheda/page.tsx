"use client"

import Link from "next/link"
import { ArrowLeft, Printer, Trash2 } from "lucide-react"
import { consulted } from "@/lib/sources"
import { Logo } from "../logo"
import { useApp } from "../providers"
import { Listen } from "../ui"
import { PageHead } from "../page-head"

const base = [
  "Quali documenti devo preparare per la prossima visita?",
  "A chi posso rivolgermi se ho dubbi tra una visita e l’altra?",
]

export default function Sheet() {
  const { sheet, removeSheet } = useApp()
  const all = [...sheet.map((s) => s.question), ...base]
  return (
    <div className="shell page">
      <div className="print-hide"><PageHead current="La tua scheda per il medico" title="La tua scheda per il medico"
        lead="Le domande che hai scelto, pronte da stampare o da leggere al medico. La scheda resta solo su questo dispositivo." /></div>
      <div className="print-hide row-between">
        <Link className="back" href="/cura"><ArrowLeft aria-hidden="true" size={18} />Aggiungi altre domande</Link>
        <div className="row wrap"><Listen text={all.join(" ")} label="Ascolta le domande" /><button type="button" className="button primary" onClick={() => window.print()}><Printer aria-hidden="true" size={20} />Stampa</button></div>
      </div>
      <article className="sheet">
        <header className="sheet-head"><span><Logo size={24} tone="white" />Filo Verde</span><span>Scheda per il medico</span></header>
        <div className="sheet-body">
          <h2>Domande da fare alla prossima visita</h2>
          {sheet.length === 0 && <p className="hint print-hide">Non hai ancora scelto domande. Vai su «Cerca una cura» e tocca «Chiedi al medico».</p>}
          <ol className="questions">
            {sheet.map((s) => (
              <li key={s.id}><span>{s.question}<small>{s.label}</small></span>
                <button type="button" className="remove print-hide" onClick={() => removeSheet(s.id)} aria-label={`Togli: ${s.label}`}><Trash2 aria-hidden="true" size={18} /></button>
              </li>
            ))}
            {base.map((q) => <li key={q}><span>{q}<small>Domanda di base</small></span></li>)}
          </ol>
          <p className="fine">Fonti consultate il {consulted}. La scheda non contiene dati personali e non sostituisce il parere del medico.</p>
        </div>
      </article>
    </div>
  )
}
