"use client"

import type { ReactNode } from "react"
import { LockKeyhole } from "lucide-react"
import Access from "./access"
import { useApp, type Profile } from "./providers"

type Kind = Profile["kind"]

const names: Record<Kind, string> = { cittadino: "ai cittadini", professionista: "ai professionisti sanitari" }

/**
 * Sezione riservata: senza il profilo giusto non mostra il contenuto, ma la richiesta di accesso.
 * L'accesso è simulato e resta in memoria; dopo l'accesso si resta sulla stessa pagina.
 */
export default function Gate({ allow, children }: { allow: Kind[]; children: ReactNode }) {
  const { profile } = useApp()
  if (profile && allow.includes(profile.kind)) return children
  const only = allow.length === 1 ? allow[0] : undefined
  const wrong = profile && !allow.includes(profile.kind)
  return (
    <div className="shell page gate">
      <header className="gate-head">
        <span className="gate-icon" aria-hidden="true"><LockKeyhole size={28} /></span>
        <h1>Questa sezione è riservata {only ? names[only] : "a chi ha effettuato l’accesso"}</h1>
        <p className="lead">{wrong
          ? "Con il profilo attuale non puoi aprirla. Esci e accedi con il profilo adatto."
          : "Accedi per continuare: è una simulazione, senza credenziali reali e senza dati salvati."}</p>
      </header>
      {!wrong && <Access stay only={only} title="Accedi per continuare" />}
    </div>
  )
}
