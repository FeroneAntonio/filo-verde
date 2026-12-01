"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, Search } from "lucide-react"
import { catalogGroups, catalogKinds, displayTitle, kinds, sourceHost, sourceInfo, type CatalogGroup, type CatalogKind, type SearchResult } from "@/lib/catalog-types"
import { useApp } from "../providers"
import { Combobox, type SuggestionPage } from "../combobox"

type Filter = CatalogKind | ""
type Result = SearchResult & { query: string; filter: Filter; group?: CatalogGroup }
const filters: Filter[] = ["", "scheda", "orphanet", "icd11", "issalute", "istat", "principio", "ema"]

export default function CatalogSearch() {
  const { profile } = useApp()
  const specialist = profile?.kind === "professionista"
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const [selectedGroup, setGroup] = useState<CatalogGroup | "" | undefined>()
  const group = selectedGroup ?? (specialist ? "principi" : "")
  const [groupCounts, setGroupCounts] = useState<Record<CatalogGroup, number> | null>(null)

  async function suggest(term: string, signal: AbortSignal, offset: number): Promise<SuggestionPage> {
    const response = await fetch("/api/cerca", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: term, group: group || undefined, offset }),
      signal,
    })
    if (!response.ok) return []
    const next: SearchResult = await response.json()
    // I conteggi per gruppo non dipendono dal filtro scelto: servono alle pillole in cima ai suggerimenti.
    setGroupCounts({
      patologie: catalogGroups.patologie.reduce((sum, kind) => sum + next.counts[kind], 0),
      principi: catalogGroups.principi.reduce((sum, kind) => sum + next.counts[kind], 0),
    })
    const items = next.results.map((entry) => {
      const source = sourceInfo[entry.src]
      return {
        id: entry.id,
        label: displayTitle(entry.title),
        detail: [catalogKinds[entry.kind], entry.code, source && `Fonte: ${source.label} · ${sourceHost(source.url)}`].filter(Boolean).join(" · "),
      }
    })
    return { items, total: next.total }
  }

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
      const searchGroup = specialist && group ? group : undefined
      const response = await fetch("/api/cerca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: term, kind: filter || undefined, offset, group: searchGroup }),
        signal: request.signal,
      })
      if (!response.ok) throw new Error()
      const next: SearchResult = await response.json()
      if (request.signal.aborted) return
      setResult((previous) => ({
        ...next, query: term, filter, group: searchGroup,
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

  const resultKinds: readonly CatalogKind[] = result?.group ? catalogGroups[result.group] : kinds
  const total = result ? resultKinds.reduce((sum, kind) => sum + result.counts[kind], 0) : 0

  function selectGroup(next: CatalogGroup) {
    if (group === next) return
    pending.current?.abort()
    setBusy(false)
    setResult(null)
    setError(false)
    setGroup(next)
  }
  return (
    <section className="catalog-search stack" aria-labelledby="titolo-cerca">
      {specialist && <div className="row wrap" role="group" aria-label="Tipo di ricerca">
        {([["principi", "Principio attivo"], ["patologie", "Patologia"]] as const).map(([id, label]) => (
          <button key={id} type="button" className={`button ${id === group ? "primary" : ""}`}
            aria-pressed={id === group} onClick={() => selectGroup(id)}>{label}</button>
        ))}
      </div>}
      <form className="catalog-form" onSubmit={submit} autoComplete="off">
        <label id="titolo-cerca" htmlFor="cerca-catalogo">{specialist ? group === "principi" ? "Cerca un principio attivo" : "Cerca una patologia" : "Cerca per patologia o principio attivo"}</label>
        <div className="catalog-input">
          <Combobox id="cerca-catalogo" inputRef={field} type="search" maxLength={120} required minChars={2} max={10}
            placeholder={specialist ? group === "principi" ? "Per esempio: teplizumab" : "Per esempio: SLA" : "Per esempio: diabete tipo 1, SLA, brentuximab"} value={query} onValueChange={setQuery} suggest={suggest}
            onPick={(item) => { setQuery(item.label); router.push(`/voce/${encodeURIComponent(item.id)}`) }}
            refreshKey={group}
            header={!specialist && <>
              {([["", "Tutto"], ["patologie", "Patologie"], ["principi", "Principi attivi"]] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={group === id} onClick={() => setGroup(id)}>
                  {label}{groupCounts && <span>{id ? groupCounts[id] : groupCounts.patologie + groupCounts.principi}</span>}
                </button>
              ))}
            </>} />
          <button type="submit" className="button primary"><Search aria-hidden="true" size={20} />Cerca</button>
        </div>
      </form>
      {result && (
        <fieldset className="catalog-filters">
          <legend>Filtra per tipo</legend>
          {filters.filter((kind) => !kind || resultKinds.includes(kind)).map((kind) => (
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
                    <strong>{displayTitle(entry.title)}</strong>
                    <span className="result-meta">
                      <span className="badge">{catalogKinds[entry.kind]}</span>
                      {entry.code && <small>Codice {entry.code}</small>}
                      <small>Fonte: {sourceInfo[entry.src] ? `${sourceInfo[entry.src].label} · ${sourceHost(sourceInfo[entry.src].url)}` : "catalogo delle fonti ufficiali"}</small>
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
