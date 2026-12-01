"use client"

import { useRef, useState, type FormEvent } from "react"
import { Building2, MapPin } from "lucide-react"
import type { AslMatch, CatalogSource } from "@/lib/catalog-types"
import styles from "./flow.module.css"
import { Combobox, type Suggestion, type SuggestionPage } from "../combobox"

/** «ROMANO DI LOMBARDIA» → «Romano di Lombardia»: più leggibile delle maiuscole. */
const minor = new Set(["di", "del", "della", "dei", "delle", "e", "in", "sul", "sulla"])
function readable(text: string) {
  return text.toLocaleLowerCase("it").replace(/[\p{L}]+/gu, (word, offset) =>
    offset > 0 && minor.has(word) ? word : word.charAt(0).toLocaleUpperCase("it") + word.slice(1))
}

export default function AslFinder({ sources }: { sources: CatalogSource[] }) {
  const [results, setResults] = useState<AslMatch[] | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const [town, setTown] = useState("")
  const lastMatches = useRef<AslMatch[]>([])

  // Suggerimenti mentre scrivi: comuni (e municipi) con regione e ASL di riferimento.
  async function suggest(term: string, signal: AbortSignal, offset: number): Promise<SuggestionPage> {
    if (term.length < 2) return []
    const response = await fetch("/api/asl", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: term }),
      signal,
    })
    if (!response.ok) return []
    const matches = await response.json() as AslMatch[]
    lastMatches.current = matches
    const items = matches.slice(offset, offset + 10)
      .map((match) => ({ id: match.id, label: readable(match.name), detail: `${readable(match.region)} · ${match.aslName}` }))
    return { items, total: matches.length }
  }

  function pick(item: Suggestion) {
    const match = lastMatches.current.find((row) => row.id === item.id)
    setTown(item.label)
    if (match) { setError(false); setResults([match]) }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = field.current?.value.trim() ?? ""
    if (pending) return
    if (q.length < 2) {
      field.current?.setCustomValidity("Inserisci almeno due caratteri del nome del comune.")
      field.current?.reportValidity()
      return
    }
    setPending(true)
    setResults(null)
    setError(false)
    try {
      const response = await fetch("/api/asl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q }),
      })
      if (!response.ok) throw new Error("ASL non disponibile")
      setResults(await response.json() as AslMatch[])
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  const links = sources.filter(({ id }) => id === "min-asl" || id === "min-asl-comuni")
  return (
    <section className="card accent" aria-labelledby="titolo-asl">
      <h2 id="titolo-asl"><Building2 aria-hidden="true" size={22} />Trova la tua ASL</h2>
      <p>Inserisci il nome del comune per trovare i recapiti del servizio di riferimento.</p>
      <form className="stack" onSubmit={search}>
        <label className={`region-field ${styles.field}`} htmlFor="asl-comune">Comune</label>
        <Combobox id="asl-comune" inputRef={field} type="search" required minLength={2} maxLength={100} minChars={2} max={10}
          placeholder="Per esempio: Napoli" value={town} suggest={suggest} onPick={pick}
          onValueChange={(value) => { setTown(value); field.current?.setCustomValidity("") }} />
        <div><button type="submit" className="button primary" disabled={pending}><MapPin aria-hidden="true" size={20} />Cerca ASL</button></div>
      </form>
      <div role="status" aria-atomic="true">
        {pending && <p>Ricerca in corso…</p>}
        {error && <p>La ricerca non è disponibile. Puoi consultare l’elenco del Ministero.</p>}
        {results?.length === 0 && <p>Nessun comune trovato. Prova con il nome del comune o consulta l’elenco del Ministero.</p>}
        {results && results.length > 1 && <p>Scegli il comune o il municipio di riferimento tra i {results.length} risultati.</p>}
        {results?.length === 1 && <p>Un risultato disponibile.</p>}
      </div>
      {!!results?.length && <ul className="stack">
        {results.map(({ id, name, region, aslName, year, office }) => (
          <li key={id}>
            <details open={results.length === 1 ? true : undefined} className="card">
              <summary className={styles.summary}>{readable(name)} · {readable(region)}</summary>
              <p><strong>{office?.name ?? aslName}</strong></p>
              <p className="fine">Corrispondenza comune–ASL {year}{office ? ` · Recapiti ${office.year}` : ""}.</p>
              {office ? <>
                {office.address && <p>{[office.address, [office.postcode, office.municipality].filter(Boolean).join(" "), office.province].filter(Boolean).join(", ")}</p>}
                {office.phone && <p>Telefono <a href={`tel:${office.phone.replace(/[^\d+]/gu, "")}`}>{office.phone}</a></p>}
                {office.website && /^https?:\/\//iu.test(office.website) && <p><a href={office.website}>Sito istituzionale ASL</a></p>}
                {!office.phone && !office.website && <p>Per i recapiti consulta l’elenco del Ministero.</p>}
              </> : <p>Per i recapiti consulta l’elenco del Ministero.</p>}
            </details>
          </li>
        ))}
      </ul>}
      <div className="sources"><p className="sources-title">Fonti dei dati</p>
        {links.map(({ id, ente, titolo, url, consultato_il }) => (
          <span key={id} className="source"><a href={url}>{ente} · {titolo}</a><small>Consultata il {consultato_il}</small></span>
        ))}
      </div>
    </section>
  )
}
