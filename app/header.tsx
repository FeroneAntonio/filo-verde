"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { BookOpenCheck, ChevronRight, HeartHandshake, House, LayoutGrid, LogIn, LogOut, Menu, Microscope, Route, Search, ShieldCheck, Stethoscope, Type, UserRound, X } from "lucide-react"
import { Logo } from "./logo"
import { useApp } from "./providers"

type NavLink = { href: string; label: string; icon: typeof Search }

// Ogni profilo vede solo le sue sezioni; senza accesso il menu non mostra sezioni riservate.
const menus: Record<"ospite" | "cittadino" | "professionista", NavLink[]> = {
  ospite: [
    { href: "/", label: "Home", icon: House },
    { href: "/fonti", label: "Fonti dei dati", icon: BookOpenCheck },
  ],
  cittadino: [
    { href: "/area", label: "La mia area", icon: LayoutGrid },
    { href: "/cura", label: "Percorso di cura", icon: Route },
    { href: "/online", label: "Farmaci online sicuri", icon: ShieldCheck },
  ],
  professionista: [
    { href: "/area", label: "La mia area", icon: LayoutGrid },
    { href: "/medico", label: "Accesso precoce", icon: HeartHandshake },
    { href: "/cura", label: "Catalogo clinico e studi", icon: Microscope },
  ],
}

function isCurrent(path: string, href: string) {
  if (href === "/") return path === "/"
  if (href === "/cura") return path.startsWith("/cura") || path.startsWith("/voce")
  return path.startsWith(href)
}

export default function Header() {
  const { easy, setEasy, profile, setProfile } = useApp()
  const router = useRouter()
  const links = menus[profile?.kind ?? "ospite"]
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const returnToTop = useRef(false)

  useLayoutEffect(() => {
    if (path !== "/" || !returnToTop.current) return
    returnToTop.current = false
    const frame = requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }))
    return () => cancelAnimationFrame(frame)
  }, [path])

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

  function navigateHome(event: { preventDefault: () => void }) {
    setOpen(false)
    if (path !== "/") {
      returnToTop.current = true
      return
    }

    event.preventDefault()
    if (window.location.hash || window.location.search) {
      window.history.replaceState(window.history.state, "", "/")
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  }

  return (
    <header className="site-header">
      <div className="shell masthead">
        <Link className="wordmark" href="/" scroll={false} onNavigate={navigateHome}>
          <Logo size={40} tone="white" />
          <strong>Filo Verde</strong>
        </Link>
        <nav id="menu-principale" className="mainnav" aria-label="Menu principale" data-open={open}>
          <ul>
            {links.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} aria-current={isCurrent(path, href) ? "page" : undefined}
                  scroll={href === "/" ? false : undefined} onNavigate={href === "/" ? navigateHome : undefined}>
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
          {profile ? (
            <button type="button" className="profile-chip" onClick={() => { setProfile(null); router.push("/") }}
              aria-label={`${profile.kind === "cittadino" ? profile.name.split(" ")[0] : `Ordine di ${profile.order}`}, esci dall’accesso simulato`}>
              {profile.kind === "cittadino" ? <UserRound aria-hidden="true" size={18} /> : <Stethoscope aria-hidden="true" size={18} />}
              <span>{profile.kind === "cittadino" ? profile.name.split(" ")[0] : `Ordine di ${profile.order}`}</span>
              <LogOut aria-hidden="true" size={18} />
            </button>
          ) : (
            <Link className="sheet-link" href="/#accesso"><LogIn aria-hidden="true" size={20} /><span>Accedi</span></Link>
          )}
          <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="menu-principale"
            onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
            <span>{open ? "Chiudi" : "Menu"}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
