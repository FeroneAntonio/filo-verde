import { readCatalogRequest } from "@/lib/catalog-request"
import { findAsl } from "@/lib/catalog"

export async function POST(request: Request) {
  const body = await readCatalogRequest(request)
  if (!body || typeof body.q !== "string" || body.q.length > 100 || body.q.trim().length < 2) {
    return Response.json({ error: "Inserisci il nome del comune." }, { status: 400 })
  }
  return Response.json(findAsl(body.q), { headers: { "Cache-Control": "no-store" } })
}
