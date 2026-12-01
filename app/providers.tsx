"use client"

import { createContext, use, useCallback, useEffect, useRef, useState } from "react"
import { CircleCheck } from "lucide-react"

/*
 * Stato condiviso SOLO in memoria: nessun cookie, nessun localStorage, nessun server.
 * Chiudendo la pagina, preferenze e scheda spariscono (privacy by default).
 */
export type SheetItem = { id: string; label: string; question: string }
/** Profilo dell'accesso simulato: solo in memoria, sparisce chiudendo la pagina. */
export type Profile = { kind: "cittadino"; name: string; city: string; region: string } | { kind: "professionista"; order: string; number: string }
type App = {
  easy: boolean
  setEasy: (value: boolean) => void
  sheet: SheetItem[]
  toggleSheet: (item: SheetItem) => void
  removeSheet: (id: string) => void
  inSheet: (id: string) => boolean
  notify: (text: string) => void
  profile: Profile | null
  setProfile: (profile: Profile | null) => void
}
const AppContext = createContext<App | null>(null)

export function Providers({ children }: { children: React.ReactNode }) {
  const [easy, setEasy] = useState(false)
  const [sheet, setSheet] = useState<SheetItem[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [toast, setToast] = useState({ text: "", key: 0 })
  const timer = useRef<number>(undefined)

  useEffect(() => { document.documentElement.dataset.easy = easy ? "on" : "off" }, [easy])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const notify = useCallback((text: string) => {
    window.clearTimeout(timer.current)
    setToast((t) => ({ text, key: t.key + 1 }))
    timer.current = window.setTimeout(() => setToast((t) => ({ ...t, text: "" })), 2800)
  }, [])

  const value: App = {
    easy,
    setEasy,
    sheet,
    inSheet: (id) => sheet.some((s) => s.id === id),
    toggleSheet: (item) => {
      const exists = sheet.some((s) => s.id === item.id)
      setSheet(exists ? sheet.filter((s) => s.id !== item.id) : [...sheet, item])
      notify(exists ? "Domanda tolta dalla scheda" : "Domanda aggiunta alla tua scheda")
    },
    removeSheet: (id) => setSheet(sheet.filter((s) => s.id !== id)),
    notify,
    profile,
    setProfile,
  }

  return (
    <AppContext value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast.text && <p className="toast" key={toast.key}><CircleCheck aria-hidden="true" size={20} />{toast.text}</p>}
      </div>
    </AppContext>
  )
}

export function useApp() {
  const app = use(AppContext)
  if (!app) throw new Error("useApp fuori da Providers")
  return app
}
