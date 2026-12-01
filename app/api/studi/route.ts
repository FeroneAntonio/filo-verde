import { NextResponse } from "next/server"
import snapshot from "@/data/snapshot.json"
import { conditionById } from "@/lib/conditions"
import { fetchTrialReport, type TrialReport } from "@/lib/trials"

/**
 * Studi in reclutamento per una patologia dell'elenco chiuso.
 * Prima i dati in tempo reale (cache 1 ora), poi l'istantanea datata se il registro non risponde.
 * Accetta solo identificativi noti: nessun testo libero arriva al registro esterno.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? ""
  const condition = conditionById(id)
  if (!condition) return NextResponse.json({ error: "Patologia non disponibile" }, { status: 400 })
  try {
    const report = await fetchTrialReport(condition.query)
    return NextResponse.json(report, { headers: { "Cache-Control": "public, max-age=600" } })
  } catch {
    const fallback = (snapshot as Record<string, TrialReport>)[id]
    if (!fallback) return NextResponse.json({ error: "Registro non raggiungibile" }, { status: 503 })
    return NextResponse.json({ ...fallback, live: false })
  }
}
