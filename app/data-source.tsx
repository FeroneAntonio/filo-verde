import { Database } from "lucide-react"

/** Riga «Fonte dei dati»: dice sempre da dove viene un numero o un elenco, e di quando è. */
export function DataSource({ name, href, date, note }: { name: string; href: string; date?: string; note?: string }) {
  return (
    <p className="data-source">
      <Database aria-hidden="true" size={16} />
      <span>
        Fonte dei dati: <a href={href} target="_blank" rel="noopener noreferrer">{name}</a>
        {date && <> · {date}</>}
        {note && <> · {note}</>}
      </span>
    </p>
  )
}
