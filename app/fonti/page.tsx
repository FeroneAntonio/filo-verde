import type { Metadata } from "next"
import { ArrowUpRight } from "lucide-react"
import { catalogEditorial } from "@/lib/catalog"
import { consulted, sources } from "@/lib/sources"
import { PageHead } from "../page-head"

export const metadata: Metadata = { title: "Fonti dei dati" }

// Fonti interne o con verifica ancora pendente: non vanno mostrate al pubblico.
const hidden = new Set(["drive-brief", "ons-screening", "qs-screening"])
const italianDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" })

export default function Sources() {
  const groups = new Map<string, { id: string; titolo: string; url: string; consultato_il: string }[]>()
  for (const source of catalogEditorial().fonti) {
    if (hidden.has(source.id)) continue
    groups.set(source.ente, [...(groups.get(source.ente) ?? []), source])
  }
  const editorial = Object.entries(sources)
  return (
    <div className="shell page">
      <PageHead current="Fonti dei dati" title="Da dove vengono i dati"
        lead="Ogni scheda, numero ed elenco di Filo Verde viene da una fonte pubblica. Qui trovi l’elenco completo, con l’ente e la data di consultazione." />
      <div className="stack">
        {[...groups].sort(([a], [b]) => a.localeCompare(b, "it")).map(([ente, items]) => (
          <section key={ente} className="card" aria-labelledby={`ente-${items[0].id}`}>
            <h2 id={`ente-${items[0].id}`}>{ente}</h2>
            <ul className="stack">
              {items.map((item) => (
                <li key={item.id} className="source">
                  <a href={item.url} target="_blank" rel="noopener noreferrer">{item.titolo}<ArrowUpRight aria-hidden="true" size={15} /></a>
                  <small>Consultata il <time dateTime={item.consultato_il}>{italianDate.format(new Date(item.consultato_il))}</time></small>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="card" aria-labelledby="ente-pagine">
          <h2 id="ente-pagine">Riferimenti citati nelle pagine</h2>
          <ul className="stack">
            {editorial.map(([id, item]) => (
              <li key={id} className="source">
                <a href={item.href} target="_blank" rel="noopener noreferrer">{item.name}<ArrowUpRight aria-hidden="true" size={15} /></a>
                <small>Consultata il {consulted}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
