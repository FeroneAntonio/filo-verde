import snapshot from "../../../data/snapshot.json" with { type: "json" }
import { catalogDetail, catalogEditorial, studiesForEntry } from "../../../lib/catalog.ts"
import { readCatalogRequest } from "../../../lib/catalog-request.ts"
import { getSearchScenario } from "../../../lib/search-orchestrator.ts"
import { cityName, fetchTrialReport, type Centre, type Phase, type TrialReport } from "../../../lib/trials.ts"

function recordedCentre(city: string, facility: string, status?: string | null): Centre {
  return {
    facility, city: cityName(city), country: "Italia",
    status: status ?? undefined, recruiting: status === "RECRUITING",
  }
}

function json(body: TrialReport | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } })
}

/** Al registro arriva soltanto il termine di uno scenario o una scheda in elenco chiuso. */
export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase()
  if (contentType !== "application/json") return json({ error: "Formato della richiesta non valido" }, 415)

  const body = await readCatalogRequest(request)
  if (!body || Object.keys(body).length !== 1 || typeof body.id !== "string") {
    return json({ error: "Identificativo di ricerca non valido" }, 400)
  }
  const { id } = body
  const scenario = getSearchScenario(id)
  if (scenario && scenario.status !== "CLINICAL_TRIAL_ONLY" && scenario.key !== "teplizumab" && scenario.key !== "diabete-1") {
    return json({ error: "Ricerca studi non prevista per questa voce" }, 400)
  }

  const sheet = scenario ? undefined : catalogEditorial().schede.find((entry) => entry.id === id)
  const term = scenario?.enTerm ?? sheet?.trial_query_en
  if (!term) return json({ error: "Ricerca unica non disponibile per questa voce" }, 400)

  const fallbackId = scenario?.id === "scenario:sla" ? "sla" : id
  const fallbacks = snapshot as Record<string, TrialReport>
  const fallback = Object.hasOwn(fallbacks, fallbackId) ? fallbacks[fallbackId] : undefined
  try {
    const report = await fetchTrialReport(term, scenario?.searchType, {
      includeHistoryStart: fallbackId === "sla" || fallbackId === "diabete-1",
      includeEuropeanStudies: scenario?.key === "teplizumab" || scenario?.key === "tominersen",
    })
    return json(report.historyStart || !fallback?.historyStart ? report : { ...report, historyStart: fallback.historyStart })
  } catch {
    const entry = catalogDetail(fallbackId)
    const archive = entry && studiesForEntry(entry)
    if (fallback) {
      const byId = new Map(archive?.studies.map((study) => [study.id, study]) ?? [])
      const italy = fallback.italy.map((study) => {
        const knownSites = byId.get(study.id)?.italian_institutional_centres ?? []
        const centres = study.centres.map((centre) => {
          const site = knownSites.find((candidate) =>
            cityName(candidate.city) === centre.city && candidate.name === centre.facility)
          return site?.status && (site.status === "RECRUITING") === centre.recruiting
            ? { ...centre, status: site.status }
            : centre
        })
        return { ...study, centres }
      })
      return json({ ...fallback, live: false, italy })
    }
    if (!archive?.studies.length) return json({ error: "Registro non raggiungibile" }, 503)

    const italy = archive.studies.map((study) => {
      const centres = study.italian_institutional_centres.map((centre) =>
        recordedCentre(centre.city, centre.name, centre.status))
      const covered = new Set(centres.map(({ city, status }) => JSON.stringify([city, status])))
      for (const { city, reported_statuses } of study.italy_cities) {
        const statuses = reported_statuses.length ? reported_statuses : [undefined]
        for (const status of statuses) {
          if (!covered.has(JSON.stringify([cityName(city), status]))) centres.push(recordedCentre(city, "", status))
        }
      }
      return { id: study.id, phases: study.phases as Phase[], type: study.study_type, centres }
    })
    return json({
      condition: term,
      fetchedAt: archive.date,
      live: false,
      italy: italy.filter((study) => study.centres.length),
      italyTotal: italy.length,
      europe: [],
    } satisfies TrialReport)
  }
}
