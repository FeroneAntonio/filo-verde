import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Droplet } from "lucide-react"
import { catalogEditorial } from "@/lib/catalog"
import CureFlow from "./flow"
import CatalogSearch from "./search"
import { PageHead } from "../page-head"

export const metadata: Metadata = { title: "Cerca una cura" }

const featuredIds = ["diabete-1", "sla", "sclerosi-multipla", "fibrosi-polmonare", "fibrosi-cistica", "huntington"]

export default async function Cure({ searchParams }: { searchParams: Promise<{ scheda?: string; sezione?: string }> }) {
  const { scheda, sezione } = await searchParams
  const { schede, percorsi_servizi, fonti } = catalogEditorial()
  if (scheda) {
    const sheet = schede.find((item) => item.id === scheda)
    if (!sheet) notFound()
    const sourceIds = new Set([...sheet.source_ids, ...percorsi_servizi.flatMap((item) => item.source_ids), "min-asl", "min-asl-comuni"])
    const initialTab = sezione === "viaggio" ? "viaggio" : "studi"
    return <CureFlow key={`${sheet.id}:${initialTab}`} sheet={sheet} paths={percorsi_servizi}
      sources={fonti.filter((item) => sourceIds.has(item.id))} initialTab={initialTab} />
  }

  const featured = featuredIds.flatMap((id) => schede.filter((sheet) => sheet.id === id))
  const [first, ...others] = featured
  const datasets = ["iss-az", "orphadata", "who-icd11", "istat-icd10-2005", "aifa-pa", "ema-medicines", "ctgov-italia"]
    .flatMap((id) => fonti.filter((source) => source.id === id))
  return (
    <div className="shell page">
      <PageHead current="Cerca una cura" title="Cerca una cura"
        lead="Scrivi il nome di una malattia, una sigla o un codice. Trovi schede in parole semplici, classificazioni ufficiali e studi clinici aperti in Italia." />
      <div className="with-aside">
        <div className="stack">
          <CatalogSearch />
        </div>
        <aside aria-label="Approfondimenti">
          <section className="catalog-feature" aria-labelledby="in-evidenza">
            <h2 className="aside-title" id="in-evidenza"><Droplet size={22} aria-hidden="true" />{first.name}</h2>
            <p>{first.plain}</p>
            <Link className="button primary" href="/cura?scheda=diabete-1&sezione=viaggio">
              Trova il riferimento per il tuo percorso <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link className="link" href="/voce/diabete-1">Leggi la scheda</Link>
          </section>
          <section className="stack" aria-labelledby="altre-schede">
            <h2 className="aside-title" id="altre-schede">Altre schede guidate</h2>
            <ul className="catalog-feature-list">
              {others.map((sheet) => (
                <li key={sheet.id}><Link href={`/voce/${sheet.id}`}>{sheet.name}<ArrowRight aria-hidden="true" size={18} /></Link></li>
              ))}
            </ul>
          </section>
          <section className="sources" aria-labelledby="da-dove">
            <h2 className="sources-title" id="da-dove">Da dove vengono i dati</h2>
            <ul className="stack">
              {datasets.map(({ id, ente, titolo, url, consultato_il }) => (
                <li key={id} className="source"><a href={url} target="_blank" rel="noopener noreferrer">{ente}</a><small>{titolo} · consultata il {consultato_il.split("-").reverse().join("/")}</small></li>
              ))}
            </ul>
            <Link className="link" href="/fonti">Tutte le fonti dei dati</Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
