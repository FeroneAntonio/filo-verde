import { normalizeHostname } from "./site-check.ts"

export const frenchRegistryUrl = "https://www.ordre.pharmacien.fr/je-suis/patient-grand-public/rechercher-un-site-de-vente-en-ligne-habilite-a-vendre-des-medicaments"
export const frenchRegistryCsv = "https://www.ordre.pharmacien.fr/les-sites-de-vente-en-ligne-de-medicaments.csv"

export type RegistryStatus = "PRESENTE" | "NON_PRESENTE" | "NON_DISPONIBILE" | "IN_AGGIORNAMENTO"
export type RegistryCountry = "IT" | "FR" | "UE"
export type RegistryResult = { status: RegistryStatus; checkedAt?: string | null }

export function frenchRegistryDomains(csv: string): Set<string> | null {
  const [header, ...rows] = csv.replace(/^\uFEFF/u, "").split(/\r?\n/u)
  if (!/^"?url"?;/iu.test(header)) return null

  // Il primo campo del CSV ufficiale è una URL. Ignoriamo tutti gli altri dati.
  const domains = new Set<string>()
  for (const row of rows) {
    const field = row.match(/^(?:"([^"]+)"|([^;]+));/u)
    const address = field?.[1] ?? field?.[2]
    const domain = address && normalizeHostname(address)
    if (domain) domains.add(domain)
  }
  return domains.size ? domains : null
}

export function frenchRegistryStatus(csv: string, domain: string): RegistryStatus {
  const domains = frenchRegistryDomains(csv)
  if (!domains) return "NON_DISPONIBILE"
  return domains.has(domain) ? "PRESENTE" : "NON_PRESENTE"
}
