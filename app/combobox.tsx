"use client"

import { useEffect, useId, useRef, useState, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactNode } from "react"

export type Suggestion = { id: string; label: string; detail?: string }
/** Una pagina di suggerimenti: con «total» il pannello mostra le pagine da sfogliare. */
export type SuggestionPage = Suggestion[] | { items: Suggestion[]; total: number }

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "role"> & {
  id: string
  value: string
  onValueChange: (value: string) => void
  /** Restituisce i suggerimenti per il testo scritto; può essere locale o una richiesta al server. */
  suggest: (term: string, signal: AbortSignal, offset: number) => Promise<SuggestionPage>
  onPick: (suggestion: Suggestion) => void
  minChars?: number
  max?: number
  inputRef?: React.Ref<HTMLInputElement>
  /** Contenuto in cima al pannello, per esempio i filtri; cambiando refreshKey i suggerimenti si ricaricano. */
  header?: ReactNode
  refreshKey?: string
}

/**
 * Campo con autocompletamento secondo il modello ARIA «combobox con elenco»:
 * frecce per scorrere, Invio per scegliere, Esc per chiudere, mouse o tocco sulla voce.
 */
export function Combobox({ id, value, onValueChange, suggest, onPick, minChars = 1, max = 8, inputRef, header, refreshKey, ...input }: Props) {
  const listId = useId()
  const [items, setItems] = useState<Suggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  // La funzione dei suggerimenti può cambiare a ogni rendering: si usa sempre l'ultima, senza ripetere richieste.
  const latest = useRef(suggest)
  useEffect(() => { latest.current = suggest })

  useEffect(() => {
    const term = value.trim()
    if (term.length < minChars) { setItems([]); return }
    const request = new AbortController()
    const timer = setTimeout(() => {
      latest.current(term, request.signal, page * max)
        .then((next) => {
          if (request.signal.aborted) return
          const list = Array.isArray(next) ? next : next.items
          setItems(list.slice(0, max))
          setTotal(Array.isArray(next) ? Math.min(list.length, max) : next.total)
          setActive(-1)
        })
        .catch(() => { /* senza suggerimenti il campo resta utilizzabile */ })
    }, 160)
    return () => { clearTimeout(timer); request.abort() }
  }, [value, minChars, max, refreshKey, page])

  // Testo o filtro nuovi: si riparte dalla prima pagina.
  useEffect(() => { setPage(0) }, [value, refreshKey])
  const pages = Math.ceil(total / max)

  const ready = value.trim().length >= minChars
  const shown = open && ready && (items.length > 0 || Boolean(header))
  const optionId = (index: number) => `${listId}-voce-${index}`

  function pick(item: Suggestion) {
    setOpen(false)
    onPick(item)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); return }
    if (!items.length) return
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive((index) => (index + 1) % items.length) }
    if (event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive((index) => (index <= 0 ? items.length - 1 : index - 1)) }
    if (event.key === "Enter" && shown && active >= 0) { event.preventDefault(); pick(items[active]) }
  }

  return (
    <div className="combo" onBlur={(event: FocusEvent<HTMLDivElement>) => {
      // Si chiude solo quando il focus esce dal campo e dal pannello, così i filtri si usano anche da tastiera.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
    }}>
      <input {...input} id={id} ref={inputRef} value={value} autoComplete="off"
        role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={listId}
        aria-activedescendant={shown && active >= 0 ? optionId(active) : undefined}
        onChange={(event) => { onValueChange(event.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)} onKeyDown={onKeyDown} />
      <div className="combo-panel" hidden={!shown}>
      {header && <div className="combo-header" onMouseDown={(event) => event.preventDefault()}>{header}</div>}
      {items.length === 0 && <p className="combo-empty">Nessun suggerimento con questo filtro.</p>}
      <ul id={listId} role="listbox" aria-label="Suggerimenti" className="combo-list" hidden={items.length === 0}>
        {items.map((item, index) => (
          <li key={item.id} id={optionId(index)} role="option" aria-selected={index === active}
            onMouseDown={(event) => event.preventDefault()} onClick={() => pick(item)} onMouseEnter={() => setActive(index)}>
            <strong>{item.label}</strong>
            {item.detail && <small>{item.detail}</small>}
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="combo-pager" onMouseDown={(event) => event.preventDefault()}>
          <span aria-live="polite">Risultati {page * max + 1}–{Math.min(total, (page + 1) * max)} di {total}</span>
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>‹ Precedenti</button>
          <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Successivi ›</button>
        </div>
      )}
      </div>
      <p className="visually-hidden" aria-live="polite">{shown ? `${items.length} suggerimenti: usa le frecce per sceglierne uno` : ""}</p>
    </div>
  )
}
