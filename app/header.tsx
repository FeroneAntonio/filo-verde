"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { BookOpenCheck, ChevronRight, ClipboardList, House, Menu, Search, ShieldCheck, Stethoscope, Type, X } from "lucide-react"
import { Logo } from "./logo"
import { useApp } from "./providers"

const links = [
  { href: "/", label: "Home", icon: House, mobileOnly: true },
  { href: "/cura", label: "Cerca una cura", icon: Search },
  { href: "/online", label: "Acquisti sicuri", icon: ShieldCheck },
  { href: "/medico", label: "Area professionisti", icon: Stethoscope },
  { href: "/fonti", label: "Fonti", icon: BookOpenCheck },
]

function isCurrent(path: string, href: string) {
  if (href === "/") return path === "/"
  if (href === "/cura") return path.startsWith("/cura") || path.startsWith("/voce")
  return path.startsWith(href)
}

export default function Header() {
  const { easy, setEasy, sheet } = useApp()
  const path = usePathname()
  const count = sheet.length
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)

  // Il menu mobile si chiude cambiando pagina e con il tasto Esc.
  useEffect(() => { setOpen(false) }, [path])
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setOpen(false)
      toggle.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="site-header">
      <div className="shell masthead">
        <Link className="wordmark" href="/">
          <Logo size={40} tone="white" />
          <strong>Filo Verde</strong>
        </Link>
        <nav id="menu-principale" className="mainnav" aria-label="Menu principale" data-open={open}>
          <ul>
            {links.map(({ href, label, icon: Icon, mobileOnly }) => (
              <li key={href} className={mobileOnly ? "mobile-only" : undefined}>
                <Link href={href} aria-current={isCurrent(path, href) ? "page" : undefined}>
                  <Icon className="mainnav-icon" aria-hidden="true" size={20} />
                  <span>{label}</span>
                  <ChevronRight className="mainnav-chevron" aria-hidden="true" size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-tools">
          <button type="button" className="easy-toggle" aria-pressed={easy} onClick={() => setEasy(!easy)}>
            <Type aria-hidden="true" size={18} /><span>Testo grande</span>
          </button>
          <Link className="sheet-link" href="/scheda" aria-current={path === "/scheda" ? "page" : undefined}>
            <ClipboardList aria-hidden="true" size={20} />
            <span>La mia scheda</span>
            {count > 0 && <b aria-label={`${count} ${count === 1 ? "domanda" : "domande"}`}>{count}</b>}
          </Link>
          <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="menu-principale"
            onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
            {open ? "Chiudi" : "Menu"}
          </button>
        </div>
      </div>
    </header>
  )
}
