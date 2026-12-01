"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Search } from "lucide-react"
import { catalogKinds, kinds, sourceLabels, type CatalogKind, type SearchResult } from "@/lib/catalog-types"

type Filter = CatalogKind | ""
type Result = SearchResult & { query: string; filter: Filter }
const filters: Filter[] = ["", "scheda", "orphanet", "icd11", "issalute", "istat", "principio", "ema"]

export default function CatalogSearch() {
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (location.hash === "#cerca-catalogo") field.current?.focus({ preventScroll: true })
    return () => pending.current?.abort()
  }, [])

  async function search(term: string, filter: Filter = "", offset = 0) {
    pending.current?.abort()
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setError(false)
    try {
      const response = await fetch("/api/cerca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: term, kind: filter || undefined, offset }),
        signal: request.signal,
      })
      if (!response.ok) throw new Error()
      const next: SearchResult = await response.json()
      if (request.signal.aborted) return
      setResult((previous) => ({
        ...next, query: term, filter,
        results: offset && previous ? [...previous.results, ...next.results] : next.results,
      }))
    } catch {
      if (!request.signal.aborted) setError(true)
    } finally {
      if (!request.signal.aborted) setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    if (term) void search(term)
  }

  const total = result ? kinds.reduce((sum, kind) => sum + result.counts[kind], 0) : 0
  return (
    <section className="catalog-search stack" aria-labelledby="titolo-cerca">
      <form className="catalog-form" onSubmit={submit} autoComplete="off">
        <label id="titolo-cerca" htmlFor="cerca-catalogo">Nome della patologia, sigla o codice</label>
        <div className="catalog-input">
          <input id="cerca-catalogo" ref={field} type="search" autoComplete="off" maxLength={120} required
            placeholder="Per esempio: diabete tipo 1, SLA, 5A10" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button type="submit" className="button primary"><Search aria-hidden="true" size={20} />Cerca</button>
        </div>
      </form>
      {result && (
        <fieldset className="catalog-filters">
          <legend>Filtra per tipo</legend>
          {filters.map((kind) => (
            <button type="button" className="catalog-filter" key={kind} aria-pressed={result.filter === kind}
              onClick={() => { if (kind !== result.filter) void search(result.query, kind) }}>
              {kind ? catalogKinds[kind] : "Tutto"} <span>({kind ? result.counts[kind] : total})</span>
            </button>
          ))}
        </fieldset>
      )}
      <p className="catalog-status" role="status">{busy ? "Ricerca in corso…" : error ? "" : result
        ? `${result.total === 1 ? "1 risultato" : `${result.total} risultati`} per «${result.query}»` : ""}</p>
      {error && <p className="notice" role="alert">La ricerca non è disponibile. Riprova tra poco.</p>}
      {result && (
        <div aria-busy={busy}>
          {!result.results.length && !busy && <p>Prova un’altra parola, un codice o un filtro diverso.</p>}
          <ul className="catalog-results">
            {result.results.map((entry) => (
              <li key={entry.id}>
                <Link prefetch={false} href={`/voce/${encodeURIComponent(entry.id)}`}>
                  <span className="result-text">
                    <strong>{entry.title}</strong>
                    <span className="result-meta">
                      <span className="badge">{catalogKinds[entry.kind]}</span>
                      {entry.code && <small>Codice {entry.code}</small>}
                      <small>Fonte: {sourceLabels[entry.src] ?? "catalogo delle fonti ufficiali"}</small>
                    </span>
                  </span>
                  <ArrowRight aria-hidden="true" size={20} />
                </Link>
              </li>
            ))}
          </ul>
          {result.results.length < result.total && (
            <button className="button catalog-more" type="button" disabled={busy}
              onClick={() => void search(result.query, result.filter, result.results.length)}>Mostra altri risultati</button>
          )}
        </div>
      )}
    </section>
  )
}
