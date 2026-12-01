"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ArrowRight, ClipboardCheck } from "lucide-react"
import { useApp } from "./providers"

/**
 * Barra in basso con la scheda per il medico: compare solo quando c'è almeno una domanda
 * e, per qualche secondo dopo un'aggiunta, dice «Domanda aggiunta».
 */
export default function SheetDock() {
  const { sheet, profile } = useApp()
  const path = usePathname()
  const count = sheet.length
  const previous = useRef(count)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (count > previous.current) {
      setAdded(true)
      const timer = setTimeout(() => setAdded(false), 3000)
      previous.current = count
      return () => clearTimeout(timer)
    }
    previous.current = count
  }, [count])

  if (profile?.kind !== "cittadino" || count === 0 || path === "/scheda") return null
  return (
    <aside className="sheet-dock" aria-label="La tua scheda per il medico" data-pulse={added || undefined} key={count}>
      <ClipboardCheck aria-hidden="true" size={26} />
      <p>
        <strong>{added ? "Domanda aggiunta alla scheda" : "La tua scheda per il medico"}</strong>
        <span>{count} {count === 1 ? "domanda pronta" : "domande pronte"} da portare alla visita</span>
      </p>
      <Link className="button" href="/scheda">Apri la scheda<ArrowRight aria-hidden="true" size={18} /></Link>
    </aside>
  )
}
