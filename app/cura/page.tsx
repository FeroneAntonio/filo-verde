import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { catalogEditorial } from "@/lib/catalog"
import { sourceHost } from "@/lib/catalog-types"
import CureFlow from "./flow"
import CatalogSearch from "./search"
import { PageHead } from "../page-head"

export const metadata: Metadata = { title: "Percorso di cura" }

export default async function Cure({ searchParams }: { searchParams: Promise<{ scheda?: string; sezione?: string }> }) {
  const { scheda, sezione } = await searchParams
  const { schede, percorsi_servizi, fonti } = catalogEditorial()
  if (scheda) {
    const sheet = schede.find((item) => item.id === scheda)
    if (!sheet) notFound()
    const sourceIds = new Set([...sheet.source_ids, ...percorsi_servizi.flatMap((item) => item.source_ids), "min-asl", "min-asl-comuni"])
    const initialTab = sezione === "viaggio" || sezione === "tappe" ? sezione : "studi"
    return <CureFlow key={`${sheet.id}:${initialTab}`} sheet={sheet} paths={percorsi_servizi}
      sources={fonti.filter((item) => sourceIds.has(item.id))} initialTab={initialTab} />
  }

  const datasets = ["iss-az", "orphadata", "who-icd11", "istat-icd10-2005", "aifa-pa", "ema-medicines", "ctgov-italia"]
    .flatMap((id) => fonti.filter((source) => source.id === id))
  return (
    <div className="shell page">
      <PageHead current="Percorso di cura" title="Patologie e principi attivi"
        lead="Scrivi il nome di una malattia o di un principio attivo, una sigla o un codice. Ogni risultato indica la fonte ufficiale da cui proviene." />
      <CatalogSearch />
      <section className="sources catalog-sources" aria-labelledby="da-dove">
        <h2 className="sources-title" id="da-dove">Da dove vengono i dati del catalogo</h2>
        <ul className="catalog-source-list">
          {datasets.map(({ id, ente, titolo, url, consultato_il }) => (
            <li key={id} className="source">
              <a href={url} target="_blank" rel="noopener noreferrer">{ente}</a>
              <small>{titolo}</small>
              <small>{sourceHost(url)} · consultata il {consultato_il.split("-").reverse().join("/")}</small>
            </li>
          ))}
        </ul>
        <Link className="link" href="/fonti">Tutte le fonti dei dati</Link>
      </section>
    </div>
  )
}
