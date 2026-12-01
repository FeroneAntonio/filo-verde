"use client"

import { useEffect, useState, type CSSProperties } from "react"
import { Check, LoaderCircle, X } from "lucide-react"
import { Source } from "../ui"

type Result = { label: string; ok: boolean; detail: string }

async function runChecks(): Promise<Result[]> {
  const out: Result[] = []
  out.push({ label: "Nessun cookie", ok: document.cookie === "", detail: "document.cookie è vuoto" })
  let stored = 0
  try { stored = localStorage.length + sessionStorage.length } catch { stored = 0 }
  out.push({ label: "Nessun dato salvato nel browser", ok: stored === 0, detail: `${stored} voci salvate` })
  const foreign = [...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).origin).filter((o) => o !== location.origin))]
  out.push({ label: "Nessuna richiesta a terzi dal tuo browser", ok: foreign.length === 0, detail: foreign.length ? foreign.join(", ") : "Font e script serviti dallo stesso dominio" })
  try {
    const res = await fetch(location.pathname, { method: "HEAD", cache: "no-store" })
    const missing = ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"].filter((h) => !res.headers.get(h))
    out.push({ label: "Protezioni di sicurezza attive", ok: missing.length === 0, detail: missing.length ? `Mancano: ${missing.join(", ")}` : "CSP con nonce, anti-iframe, nosniff, no-referrer, permessi spenti" })
  } catch { out.push({ label: "Protezioni di sicurezza attive", ok: false, detail: "Controllo non riuscito" }) }
  out.push({ label: "Nessun dato nell’indirizzo", ok: location.search === "", detail: "Ricerche e scelte non finiscono in URL o cronologia" })
  return out
}

export default function Privacy() {
  const [results, setResults] = useState<Result[] | null>(null)
  useEffect(() => { runChecks().then(setResults) }, [])
  return (
    <div className="shell page">
      <p className="kicker">Privacy e sicurezza</p>
      <h1>Il dato più protetto <em>è quello che non raccogliamo.</em></h1>
      <p className="lead">Niente registrazione, niente cookie, niente tracciamento. Patologia, regione, scheda e annunci restano sul tuo dispositivo. Al registro pubblico degli studi arriva solo il nome della patologia, da un elenco chiuso.</p>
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
          <li>GDPR, art. 5 e 25: minimizzazione e privacy by design. Art. 9: i dati sanitari sono categoria particolare, e noi non li raccogliamo.</li>
          <li>Per un servizio reale: accesso con SPID/CIE solo se serve, hosting in UE, valutazione d’impatto (DPIA), test secondo OWASP ASVS.</li>
        </ul>
        <Source id="gdpr" />
      </section>
    </div>
  )
}
