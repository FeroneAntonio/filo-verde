export const italianRegistryUrl = "https://www.salute.gov.it/LogoCommercioElettronico/CercaSitoEComm"
export const europeanRegistryUrl = "https://www.ema.europa.eu/en/human-regulatory-overview/public-health-threats/falsified-medicines-overview/buying-medicines-online"

type DemoEntry = {
  domain: string
  scope: "IT" | "UE"
  countryName: string
  authorityName: string
  registryReferenceUrl: string
}

// Esempi sintetici: .test è un dominio riservato ai test (RFC 2606).
export const demoWhitelist = [
  {
    domain: "farmacia-esempio.it.test", scope: "IT", countryName: "Italia",
    authorityName: "Ministero della Salute", registryReferenceUrl: italianRegistryUrl,
  },
  {
    domain: "pharmacie-exemple.fr.test", scope: "UE", countryName: "Francia",
    authorityName: "Autorità nazionale competente (Francia)", registryReferenceUrl: europeanRegistryUrl,
  },
  {
    domain: "apotheke-beispiel.de.test", scope: "UE", countryName: "Germania",
    authorityName: "Autorità nazionale competente (Germania)", registryReferenceUrl: europeanRegistryUrl,
  },
  {
    domain: "farmacia-ejemplo.es.test", scope: "UE", countryName: "Spagna",
    authorityName: "Autorità nazionale competente (Spagna)", registryReferenceUrl: europeanRegistryUrl,
  },
] as const satisfies readonly DemoEntry[]

export const absentDemoDomain = "negozio-esempio.test"

export type DomainResult =
  | { status: "AUTORIZZATO_IT" | "AUTORIZZATO_UE"; entry: DemoEntry }
  | { status: "NON_PRESENTE"; domain: string }
  | { status: "INPUT_NON_VALIDO" }

export function normalizeHostname(input: string): string | null {
  const value = input.trim()
  if (!value || /[\u0000-\u001f\u007f\\]/u.test(value)) return null

  const scheme = value.match(/^([a-z][a-z\d+.-]*):\/\//iu)
  if (scheme && !/^https?$/iu.test(scheme[1])) return null
  const authority = value.slice(scheme?.[0].length ?? 0).split(/[/?#]/u, 1)[0]
  if (!authority || /[@\s]/u.test(authority)) return null

  let url: URL
  try {
    url = new URL(scheme ? value : `https://${value}`)
  } catch {
    return null
  }
  if (url.username || url.password) return null

  const hostname = url.hostname.toLowerCase().replace(/^www\./u, "").replace(/\.$/u, "")
  const labels = hostname.split(".")
  return labels.length > 1 && labels.every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/u.test(label))
    ? hostname : null
}

export function checkDomain(input: string): DomainResult {
  const domain = normalizeHostname(input)
  if (!domain) return { status: "INPUT_NON_VALIDO" }
  const entry = demoWhitelist.find((candidate) => candidate.domain === domain)
  if (!entry) return { status: "NON_PRESENTE", domain }
  return { status: entry.scope === "IT" ? "AUTORIZZATO_IT" : "AUTORIZZATO_UE", entry }
}
