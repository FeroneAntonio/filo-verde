"use client"

import { useId, type KeyboardEvent, type ReactNode } from "react"

type TabItem<Id extends string> = { id: Id; label: string; icon?: ReactNode; caption?: string }
type Props<Id extends string> = {
  label: string
  items: readonly TabItem<Id>[]
  active: Id
  idPrefix?: string
  onSelect: (id: Id) => void
  children: (id: Id, active: boolean) => ReactNode
}

export function Tabs<Id extends string>({ label, items, active, idPrefix, onSelect, children }: Props<Id>) {
  const generated = useId()
  const prefix = idPrefix ?? generated
  const tabId = (id: Id) => `${prefix}-tab-${id}`
  const panelId = (id: Id) => `${prefix}-panel-${id}`

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = {
      ArrowLeft: (index + items.length - 1) % items.length,
      ArrowRight: (index + 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key]
    if (next === undefined) return
    const id = items[next].id
    event.preventDefault()
    onSelect(id)
    document.getElementById(tabId(id))?.focus()
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={label}>
        {items.map(({ id, label: title, icon, caption }, index) => (
          <button key={id} type="button" role="tab" id={tabId(id)} aria-controls={panelId(id)}
            aria-selected={id === active} tabIndex={id === active ? 0 : -1}
            onClick={() => onSelect(id)} onKeyDown={(event) => moveFocus(event, index)}>
            {icon}{caption ? <span>{title}<small>{caption}</small></span> : title}
          </button>
        ))}
      </div>
      {items.map(({ id }) => (
        <div key={id} className="tab-panel" role="tabpanel" hidden={id !== active}
          id={panelId(id)} aria-labelledby={tabId(id)} tabIndex={0}>
          {children(id, id === active)}
        </div>
      ))}
    </>
  )
}
