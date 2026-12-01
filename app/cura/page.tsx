import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Droplet } from "lucide-react"
import { catalogEditorial } from "@/lib/catalog"
import CureFlow from "./flow"
import CatalogSearch from "./search"

export const metadata: Metadata = { title: "Arrivare alla cura" }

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
  return (
    <div className="shell page">
      <header className="catalog-heading">
        <p className="kicker">Arrivare alla cura</p>
        <h1>Cerca nel catalogo delle fonti sanitarie</h1>
        <p className="lead">Trova schede, classificazioni e riferimenti ufficiali per capire da dove partire.</p>
      </header>
      <CatalogSearch />
      <section className="stack" aria-labelledby="in-evidenza">
        <h2 className="section-h" id="in-evidenza">In evidenza</h2>
        <article className="catalog-feature">
          <Droplet size={30} aria-hidden="true" />
          <div className="catalog-feature-text">
            <h3>{first.name}</h3>
            <p>{first.plain}</p>
            <div className="row wrap">
              <Link className="button primary" href="/cura?scheda=diabete-1&sezione=viaggio">
                Trova il riferimento per il tuo percorso <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <Link className="link" href="/voce/diabete-1">Leggi la scheda</Link>
            </div>
          </div>
        </article>
        <ul className="catalog-feature-list">
          {others.map((sheet) => (
            <li key={sheet.id}><Link href={`/voce/${sheet.id}`}>{sheet.name}<ArrowRight aria-hidden="true" size={18} /></Link></li>
          ))}
        </ul>
      </section>
    </div>
  )
}
