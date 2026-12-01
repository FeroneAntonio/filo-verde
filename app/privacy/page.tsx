"use client"

import { useEffect, useState, type CSSProperties } from "react"
import { Check, LoaderCircle, X } from "lucide-react"
import { Source } from "../ui"
import { PageHead } from "../page-head"

type Result = { label: string; ok: boolean; detail: string }

async function runChecks(): Promise<Result[]> {
  const out: Result[] = []
  out.push({ label: "Nessun cookie", ok: document.cookie === "", detail: "document.cookie è vuoto" })
  try {
    const stored = localStorage.length + sessionStorage.length
    out.push({ label: "Nessun dato salvato nel browser", ok: stored === 0, detail: `${stored} voci salvate` })
  } catch {
    out.push({ label: "Nessun dato salvato nel browser", ok: false, detail: "Archiviazione locale non verificabile in questa sessione" })
  }
  const foreign = [...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).origin).filter((o) => o !== location.origin))]
  out.push({ label: "Nessuna richiesta a terzi dal tuo browser", ok: foreign.length === 0, detail: foreign.length ? foreign.join(", ") : "Font e script serviti dallo stesso dominio" })
  try {
    const res = await fetch(location.pathname, { method: "HEAD", cache: "no-store" })
    const missing = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"].filter((h) => !res.headers.get(h))
    out.push({ label: "Protezioni di sicurezza attive", ok: missing.length === 0, detail: missing.length ? `Mancano: ${missing.join(", ")}` : "CSP con nonce, anti-iframe, nosniff, no-referrer, permessi spenti" })
  } catch { out.push({ label: "Protezioni di sicurezza attive", ok: false, detail: "Controllo non riuscito" }) }
  return out
}

export default function Privacy() {
  const [results, setResults] = useState<Result[] | null>(null)
  useEffect(() => { runChecks().then(setResults) }, [])
  return (
    <div className="shell page">
      <PageHead current="Privacy" title={<>Il dato più protetto <em>è quello che non raccogliamo.</em></>}
        lead="Niente registrazione, niente cookie, niente tracciamento. Le ricerche nel catalogo e dei comuni passano al server di Filo Verde e non vengono salvate dall’app. La regione scelta, le domande per il medico e gli annunci restano sul dispositivo. Gli indirizzi delle schede identificano voci pubbliche del catalogo. Il testo cercato non compare negli indirizzi. Al registro pubblico degli studi arriva solo un termine predefinito." />
      {process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY && <p className="notice">La mappa dei centri utilizza Google Maps. Il servizio riceve i dati tecnici necessari a mostrare l’inquadratura. Il domicilio di prova e il calcolo delle distanze restano nel browser.</p>}
      <section className="live" aria-labelledby="titolo-live">
        <h2 id="titolo-live">Controlli dal vivo, nel tuo browser</h2>
        <p role="status" className="live-score">{results ? `${results.filter((r) => r.ok).length} di ${results.length} superati` : <><LoaderCircle className="spin" aria-hidden="true" size={18} />Controllo in corso…</>}</p>
        <ul>
          {(results ?? []).map((r, i) => (
            <li key={r.label} data-ok={r.ok || undefined} style={{ "--i": i } as CSSProperties}>
              <span aria-hidden="true">{r.ok ? <Check size={16} strokeWidth={3} /> : <X size={16} strokeWidth={3} />}</span>
              <span><strong>{r.label}</strong><small>{r.detail}</small></span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2>Le regole che seguiamo</h2>
        <ul className="plain-list">
          <li>GDPR, art. 5 e 25: minimizzazione e privacy by design. Non inserire nominativi, referti o altri dati personali nei campi di ricerca.</li>
          <li>Per un servizio reale: accesso con SPID/CIE solo se serve, hosting in UE, valutazione d’impatto (DPIA), test secondo OWASP ASVS.</li>
        </ul>
        <Source id="gdpr" />
      </section>
    </div>
  )
}
