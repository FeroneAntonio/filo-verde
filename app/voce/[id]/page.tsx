import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowUpRight } from "lucide-react"
import { catalogDetail, catalogEditorial, europeanTwin, searchCatalog, studiesForEntry } from "@/lib/catalog"
import { catalogKinds, displayTitle, normalizeCatalog, type CatalogSource, type CatalogTrial } from "@/lib/catalog-types"
import { cityName, locationStatus, phaseInfo, type Phase } from "@/lib/trials"
import { Ask, SheetBar } from "@/app/ui"
import styles from "./page.module.css"
import { PageHead } from "@/app/page-head"
import TrackEntry from "@/app/track-entry"
import { hospitals, resolveEntry } from "@/lib/regulatory"
import StatusSection from "./status"
import { getSearchScenario } from "@/lib/search-orchestrator"
import ScenarioPage from "./scenario"
import { scenarioIngredients } from "@/lib/scenario-ingredients"

type DetailPageProps = { params: Promise<{ id: string }> }

const italianDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" })
const studyTypeLabels: Readonly<Record<string, string>> = {
  INTERVENTIONAL: "Studio di intervento",
  OBSERVATIONAL: "Studio osservazionale",
  EXPANDED_ACCESS: "Accesso allargato",
}

function Attribution({ source, href = source.url }: { source: CatalogSource; href?: string }) {
  return (
    <li className="source">
      <a href={href} target="_blank" rel="noopener noreferrer">
        {source.ente} · {source.titolo} <ArrowUpRight aria-hidden="true" size={16} />
      </a>
      <small>Consultata il <time dateTime={source.consultato_il}>{italianDate.format(new Date(source.consultato_il))}</time></small>
    </li>
  )
}

function CatalogStudy({ study }: { study: CatalogTrial }) {
  const phaseLabels = study.phases.flatMap((phase) =>
    phase !== "NA" && Object.hasOwn(phaseInfo, phase) ? [phaseInfo[phase as Phase].label] : []
  )

  return (
    <li className="card">
      <h3><a href={study.url} target="_blank" rel="noopener noreferrer">{study.id}</a></h3>
      <p>{[studyTypeLabels[study.study_type], ...phaseLabels].filter(Boolean).join(" · ") || "Tipo non indicato"}</p>
      <ul className="fine" aria-label="Stati riportati per città">
        {study.italy_cities.map(({ city, reported_statuses }) => (
          <li key={city}><strong>{cityName(city)}</strong> · {reported_statuses.length ? reported_statuses.map((status) => locationStatus(status)).join(", ") : locationStatus(null)}</li>
        ))}
        {study.italy_cities.length === 0 && <li>Sede italiana · {locationStatus(null)}</li>}
      </ul>
      {study.italian_institutional_centres.length > 0 && (
        <details>
          <summary>Nomi e stato delle singole sedi</summary>
          <ul className="fine">
            {study.italian_institutional_centres.map(({ name, city, status }, index) => (
              <li key={index}><strong>{cityName(city)}</strong> · {name.replace(/\s*\/ID#.*$/u, "")} · {locationStatus(status)}</li>
            ))}
          </ul>
        </details>
      )}
    </li>
  )
}

function decodeEntrySegment(segment: string) {
  try {
    return decodeURIComponent(segment)
  } catch {
    return ""
  }
}

export async function generateMetadata({ params }: DetailPageProps): Promise<Metadata> {
  const id = decodeEntrySegment((await params).id)
  const scenario = getSearchScenario(id)
  if (scenario) return { title: scenario.title }
  const entry = catalogDetail(id)
  return { title: entry ? displayTitle(entry.title) : "Voce del catalogo" }
}

export default async function CatalogEntryPage({ params }: DetailPageProps) {
  const id = decodeEntrySegment((await params).id)
  const scenario = getSearchScenario(id)
  if (scenario) return <ScenarioPage key={scenario.id} scenario={scenario} {...scenarioIngredients(scenario)} />
  const entry = catalogDetail(id)
  if (!entry) notFound()

  const editorial = catalogEditorial()
  const sheet = entry.kind === "scheda" ? editorial.schede.find((item) => item.id === entry.id) : undefined
  const sources = [...new Set([entry.src, ...(sheet?.source_ids ?? [])])]
    .map((id) => editorial.fonti.find((source) => source.id === id))
    .filter((source) => source !== undefined)
  const isNomenclature = entry.kind === "principio" || entry.kind === "ema"
  const article = !isNomenclature && entry.kind !== "issalute"
    ? searchCatalog(entry.title, "issalute").results.find((item) => normalizeCatalog(item.title) === normalizeCatalog(entry.title))
    : undefined
  const trialSource = editorial.fonti.find((source) => source.id === "ctgov-italia")
  const ctis = editorial.fonti.find((source) => source.id === "ctis")
  const snapshot = isNomenclature ? undefined : studiesForEntry(entry)
  const twin = entry.kind === "principio" ? europeanTwin(entry.title) : undefined
  // Le quattro casistiche: stato regolatorio, studi e centri, dai soli dati pubblici del catalogo.
  const resolution = resolveEntry(entry, snapshot?.studies ?? [],
    [
      sheet?.trial_query_en,
      entry.kind === "icd11" ? entry.title : undefined,
      ...(entry.kind === "icd11" ? entry.syn ?? [] : []),
      // Nomi inglesi OMS dei codici ICD-11 della scheda, per collegare i temi MeSH di EMA.
      ...(sheet?.icd11_codes ?? []).map((code) => searchCatalog(code, "icd11").results[0]?.title),
    ].filter((term): term is string => Boolean(term)))
  const title = displayTitle(entry.title)
  const codes = [...new Set([...(entry.code ? [entry.code] : []), ...(entry.codes ?? [])])]
  const introduction = sheet?.plain.trim()
  const descriptions = introduction ? [introduction] : (entry.definitions ?? []).map((text) => text.trim()).filter(Boolean)
  const question = sheet?.questions[0] ?? (isNomenclature
    ? `Dove posso verificare il significato della voce di nomenclatura «${title}»?`
    : `A quale fonte o servizio posso rivolgermi per approfondire «${title}»?`)

  return (
    <article className={`shell page ${styles.entry}`}>
      <PageHead crumbs={[{ href: "/cura", label: "Percorso di cura" }]} current={title} title={title}>
        <p><span className="badge">{catalogKinds[entry.kind]}</span></p>
        {codes.length > 0 && (
          <p className="fine">
            {isNomenclature ? "Codici ATC" : entry.kind === "orphanet" ? "Codice ORPHA" : codes.length === 1 ? "Codice" : "Codici"} · {codes.join(", ")}
          </p>
        )}
        {entry.status && <p className="fine">Stato nel catalogo · {entry.status}</p>}
      </PageHead>
      <TrackEntry id={entry.id} title={title} />
      <StatusSection resolution={resolution} hospitals={hospitals()} title={title} sheetId={sheet?.trial_query_en ? sheet.id : undefined} />
      <div className="with-aside">
      <div className="stack">

      {descriptions.length > 0 && (
        <section className="card" aria-labelledby="voce-in-breve">
          <h2 id="voce-in-breve">{introduction ? "In parole semplici" : "Definizione di Orphanet"}</h2>
          {descriptions.map((text) => <p key={text}>{text}</p>)}
        </section>
      )}

      {sheet && (
        <div className="row wrap">
          <Link className="button primary" href={{ pathname: "/cura", query: { scheda: sheet.id } }}>
            Apri la scheda guidata
          </Link>
          {sheet.id === "diabete-1" && (
            <Link className="button" href={{ pathname: "/cura", query: { scheda: sheet.id, sezione: "viaggio" } }}>
              Trova il riferimento per il tuo percorso
            </Link>
          )}
        </div>
      )}

      <section className="card" aria-labelledby="voce-fonti">
        <h2 id="voce-fonti">Da dove viene questa voce</h2>
        <ul className="stack">
          {sources.map((source) => <Attribution key={source.id} source={source} />)}
        </ul>
        {entry.url && entry.url !== sources[0]?.url && (
          <p><a className="link" href={entry.url} target="_blank" rel="noopener noreferrer">Apri la voce nella fonte ufficiale <ArrowUpRight aria-hidden="true" size={16} /></a></p>
        )}
        {twin && (
          <p className="eu-twin">
            <strong>Presente anche nei dati europei di EMA</strong>
            <span>Lo stesso principio attivo compare tra i medicinali valutati dall’Agenzia europea: qui mostriamo la voce italiana di AIFA, che vale per l’Italia.</span>
            <a className="link" href={twin.url ?? editorial.fonti.find((source) => source.id === "ema-medicines")?.url} target="_blank" rel="noopener noreferrer">
              Vedi il dato EMA <ArrowUpRight aria-hidden="true" size={16} />
            </a>
          </p>
        )}
        {article?.url && (
          <p><a className="link" href={article.url} target="_blank" rel="noopener noreferrer">Leggi su ISSalute · {article.title} <ArrowUpRight aria-hidden="true" size={16} /></a></p>
        )}
      </section>

      {snapshot && (
        <section className="stack" aria-labelledby="voce-studi">
          <h2 id="voce-studi" className="section-h">Studi nel registro pubblico</h2>
          <p className="fine">Dati salvati il <time dateTime={snapshot.date}>{italianDate.format(new Date(snapshot.date))}</time>.</p>
          {snapshot.studies.length ? (
            <>
              <p>Lo stato riportato riguarda la sede o le sedi nella città. Il centro valuta la partecipazione insieme al medico.</p>
              <ul className="studies">
                {snapshot.studies.slice(0, 3).map((study) => <CatalogStudy key={study.id} study={study} />)}
              </ul>
              {snapshot.studies.length > 3 && (
                <details>
                  <summary>Mostra gli altri {snapshot.studies.length - 3} studi in questo archivio</summary>
                  <ul className="studies">
                    {snapshot.studies.slice(3).map((study) => <CatalogStudy key={study.id} study={study} />)}
                  </ul>
                </details>
              )}
            </>
          ) : <p>Non abbiamo trovato studi associati a questa voce nei dati salvati. Puoi consultare i registri ufficiali qui sotto.</p>}
          <ul className="sources">
            {trialSource && <Attribution source={trialSource} />}
            {ctis && <Attribution source={ctis} href={ctis.data_url ?? ctis.url} />}
          </ul>
        </section>
      )}

      </div>
      <aside aria-label="La tua scheda">
        <SheetBar />
        <section className="card" aria-labelledby="voce-domanda">
          <h2 id="voce-domanda" className="aside-title">Una domanda per il medico</h2>
          <p>{question}</p>
          <Ask item={{ id: `voce-${entry.id}`, label: title, question }} />
        </section>
      </aside>
      </div>
    </article>
  )
}
