import { readCatalogRequest } from "@/lib/catalog-request"
import { searchCatalog } from "@/lib/catalog"
import { catalogGroups, kinds, type CatalogGroup, type CatalogKind } from "@/lib/catalog-types"

export async function POST(request: Request) {
  const body = await readCatalogRequest(request)
  if (!body || typeof body.q !== "string" || body.q.length > 120 || !body.q.trim()
    || (body.kind !== undefined && !kinds.includes(body.kind as CatalogKind))
    || (body.group !== undefined && !Object.hasOwn(catalogGroups, body.group as string))
    || (body.offset !== undefined && (typeof body.offset !== "number" || !Number.isSafeInteger(body.offset) || body.offset < 0))) {
    return Response.json({ error: "Controlla i dati della ricerca." }, { status: 400 })
  }
  return Response.json(searchCatalog(body.q, body.kind as CatalogKind | undefined, body.offset as number | undefined, body.group as CatalogGroup | undefined), {
    headers: { "Cache-Control": "no-store" },
  })
}
