import { NextResponse } from "next/server"
import snapshot from "@/data/snapshot.json"
import { catalogDetail, catalogEditorial, studiesForEntry } from "@/lib/catalog"
import { readCatalogRequest } from "@/lib/catalog-request"
import { cityName, fetchTrialReport, type Centre, type Phase, type TrialReport } from "@/lib/trials"

function recordedCentre(city: string, facility: string, status?: string | null): Centre {
  return {
    facility, city: cityName(city), country: "Italia",
    status: status ?? undefined, recruiting: status === "RECRUITING",
  }
}

function json(body: TrialReport | { error: string }, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
}

/** Il registro riceve soltanto il termine di una scheda curata. */
export async function POST(request: Request) {
  const body = await readCatalogRequest(request)
  const id = body?.id
  if (typeof id !== "string") return json({ error: "Patologia non disponibile" }, 400)
  const sheet = catalogEditorial().schede.find((entry) => entry.id === id)
  if (!sheet) return json({ error: "Patologia non disponibile" }, 400)
  if (!sheet.trial_query_en) {
    return json({ error: "Ricerca unica non disponibile per questa scheda" }, 400)
  }

  try {
    const report = await fetchTrialReport(sheet.trial_query_en)
    return json(report)
  } catch {
    const fallback = (snapshot as Record<string, TrialReport>)[id]
    const entry = catalogDetail(id)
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
      condition: sheet.trial_query_en,
      fetchedAt: archive.date,
      live: false,
      italy: italy.filter((study) => study.centres.length),
      italyTotal: italy.length,
      europe: [],
    } satisfies TrialReport)
  }
}
