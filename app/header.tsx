"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ClipboardList, Type } from "lucide-react"
import { Logo } from "./logo"
import { useApp } from "./providers"

const links = [
  { href: "/cura", label: "Arrivare alla cura" },
  { href: "/online", label: "Comprare sicuro online" },
  { href: "/medico", label: "Per i medici" },
]

export default function Header() {
  const { easy, setEasy, sheet } = useApp()
  const path = usePathname()
  return (
    <header className="site-header">
      <div className="shell header">
        <Link className="wordmark" href="/" aria-label="Filo Verde, pagina iniziale"><Logo size={30} />Filo Verde</Link>
        <nav aria-label="Sezioni">
          {links.map((l) => <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>{l.label}</Link>)}
        </nav>
        <div className="header-tools">
          <button type="button" className="easy-toggle" aria-pressed={easy} onClick={() => setEasy(!easy)}>
            <Type aria-hidden="true" size={18} />{easy ? "Modalità facile attiva" : "Modalità facile"}
          </button>
          <Link className="sheet-link" href="/scheda" aria-label={`La tua scheda, ${sheet.length} domande`}>
            <ClipboardList aria-hidden="true" size={20} />{sheet.length > 0 && <b>{sheet.length}</b>}
          </Link>
        </div>
      </div>
    </header>
  )
}
