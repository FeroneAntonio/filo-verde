"use client"

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CircleCheck } from "lucide-react"
import { cityCoordinates } from "@/lib/geo"

/*
 * Stato condiviso SOLO in memoria: nessun cookie, nessun localStorage, nessun server.
 * Chiudendo la pagina, preferenze e scheda spariscono (privacy by default).
 */
export type SheetItem = { id: string; label: string; question: string }
/** Profilo dell'accesso simulato: solo in memoria, sparisce chiudendo la pagina. */
/** Domicilio di prova: usato solo nel browser, per la regione e per ordinare i centri per distanza. */
export type Domicile = { regionCode: string; cap: string; lat: number; lng: number }
export type Profile = { kind: "cittadino"; name: string; city: string; region: string; domicile: Domicile } | { kind: "professionista"; order: string; number: string }
/** Dove la persona si è fermata: serve ai riquadri «riprendi» della sua area. Solo in memoria. */
export type Progress = {
  sheet?: { id: string; name: string; tab: "studi" | "tappe" | "viaggio" }
  quiz?: { answered: number; score: number; total: number; points?: number; maxPoints?: number }
  checklist?: { id: string; title: string; done: number; total: number }
  entry?: { id: string; title: string }
}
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
  progress: Progress
  track: (next: Partial<Progress>) => void
}
const AppContext = createContext<App | null>(null)

export function Providers({ children }: { children: React.ReactNode }) {
  const [easy, setEasy] = useState(false)
  const [sheet, setSheet] = useState<SheetItem[]>([])
  const [profile, setProfileState] = useState<Profile | null>(null)
  const [progress, setProgress] = useState<Progress>({})
  const track = useCallback((next: Partial<Progress>) => setProgress((current) => ({ ...current, ...next })), [])
  // Uscendo dal profilo si azzerano anche i progressi.
  const setProfile = useCallback((next: Profile | null) => { setProfileState(next); if (!next) setProgress({}) }, [])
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
    progress,
    track,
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

export function useProfileLocation() {
  const { profile } = useApp()
  return useMemo((): { city?: string; origin?: [number, number] } => {
    if (profile?.kind === "cittadino") {
      const { lat, lng } = profile.domicile
      return { city: profile.city, origin: [lat, lng] }
    }
    if (profile?.kind === "professionista") {
      return { city: profile.order, origin: cityCoordinates(profile.order) }
    }
    return {}
  }, [profile])
}
