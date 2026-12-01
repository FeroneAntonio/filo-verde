import italianSnapshot from "@/data/italian-pharmacy-registry.json"
import { italianRegistryLookup } from "@/lib/italian-pharmacy-registry"
import { readCatalogRequest } from "@/lib/catalog-request"
import { frenchRegistryCsv, frenchRegistryStatus, type RegistryResult } from "@/lib/pharmacy-registry"
import { normalizeHostname } from "@/lib/site-check"

const checkItalianRegistry = italianRegistryLookup(italianSnapshot)

function json(body: RegistryResult | { status: "INPUT_NON_VALIDO" }, code = 200) {
  return Response.json(body, { status: code, headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  const body = await readCatalogRequest(request)
  const domain = typeof body?.domain === "string" ? normalizeHostname(body.domain) : null
  const country = body?.country ?? "FR"
  if (!domain || body?.domain !== domain || (country !== "IT" && country !== "FR" && country !== "UE")) {
    return json({ status: "INPUT_NON_VALIDO" }, 400)
  }

  if (country === "IT") return json(checkItalianRegistry(domain))
  if (country === "UE") return json({ status: "NON_DISPONIBILE" })

  try {
    const result = await fetch(frenchRegistryCsv, { redirect: "error", next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) })
    if (!result.ok) return json({ status: "NON_DISPONIBILE" }, 503)
    const status = frenchRegistryStatus(await result.text(), domain)
    return json({ status }, status === "NON_DISPONIBILE" ? 503 : 200)
  } catch {
    return json({ status: "NON_DISPONIBILE" }, 503)
  }
}
