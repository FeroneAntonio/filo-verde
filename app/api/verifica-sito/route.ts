import { readCatalogRequest } from "@/lib/catalog-request"
import { frenchRegistryCsv, frenchRegistryDomains } from "@/lib/pharmacy-registry"
import { normalizeHostname } from "@/lib/site-check"

function json(status: string, code = 200) {
  return Response.json({ status }, { status: code, headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  const body = await readCatalogRequest(request)
  const domain = typeof body?.domain === "string" ? normalizeHostname(body.domain) : null
  if (!domain || body?.domain !== domain) return json("INPUT_NON_VALIDO", 400)

  try {
    const result = await fetch(frenchRegistryCsv, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) })
    if (!result.ok) return json("NON_DISPONIBILE", 503)

    const domains = frenchRegistryDomains(await result.text())
    if (!domains) return json("NON_DISPONIBILE", 503)
    return json(domains.has(domain) ? "PRESENTE" : "NON_PRESENTE")
  } catch {
    return json("NON_DISPONIBILE", 503)
  }
}
