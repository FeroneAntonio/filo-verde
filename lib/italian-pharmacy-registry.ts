import { createHash } from "node:crypto"
import type { RegistryResult } from "./pharmacy-registry.ts"

type ItalianSnapshot = {
  checkedAt: string | null
  regions: number
  totalRegions: number
  domains: readonly string[]
  updating: readonly string[]
}

export function italianRegistryLookup(snapshot: ItalianSnapshot) {
  const listed = new Set(snapshot.domains)
  const updating = new Set(snapshot.updating)
  return (domain: string): RegistryResult => {
    const key = createHash("sha256").update(domain).digest("hex")
    const { checkedAt } = snapshot
    if (listed.has(key)) return { status: "PRESENTE", checkedAt }
    if (updating.has(key)) return { status: "IN_AGGIORNAMENTO", checkedAt }
    return {
      status: checkedAt && snapshot.regions === snapshot.totalRegions ? "NON_PRESENTE" : "NON_DISPONIBILE",
      checkedAt,
    }
  }
}
