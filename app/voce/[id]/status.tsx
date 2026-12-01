"use client"

import Link from "next/link"
import { ArrowUpRight, Building2, CircleCheck, Clock, FlaskConical, Hospital as HospitalIcon, MapPin } from "lucide-react"
import { cityInRegion, regions } from "@/lib/conditions"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import { displayTitle, sourceInfo } from "@/lib/catalog-types"
import type { CaseKey, Hospital, Molecule, Resolution } from "@/lib/regulatory"
import { phaseInfo, type Phase } from "@/lib/trials"
import { sources } from "@/lib/sources"
import { useApp } from "@/app/providers"
import { Ask } from "@/app/ui"
import CentresMap from "./centres-map"
import CountryChart from "./country-chart"
import IngredientProgressSection from "./ingredient-progress"
import type { IngredientProgress } from "@/lib/molecule-progress"
import { ResearchTimeline } from "./research-timeline"
import { useTrialReport } from "./scenario-trials"
import styles from "./page.module.css"

const caseInfo: Record<CaseKey, { label: string; plain: string; icon: typeof CircleCheck; tone: string }> = {
  SSN_AVAILABLE: { label: "Presente nelle liste AIFA", plain: "Verifica con la fonte ufficiale il rimborso SSN per l’indicazione.", icon: CircleCheck, tone: "ok" },
  EMA_APPROVED_PENDING_IT: { label: "Autorizzato EMA · stato italiano da verificare", plain: "Le fonti del catalogo documentano l’autorizzazione europea. Per lo stato italiano fa fede la fonte AIFA.", icon: Clock, tone: "warn" },
  CLINICAL_TRIAL_ONLY: { label: "Ricerca clinica documentata", plain: "Il catalogo riporta studi clinici collegati. Lo stato di ciascuno dipende dal registro.", icon: FlaskConical, tone: "info" },
  REFERENCE_CENTERS_ONLY: { label: "Nessun medicinale o studio collegato nei dati consultati", plain: "Il punto di partenza sono i centri di riferimento. Le fonti ufficiali possono avere altri dati.", icon: HospitalIcon, tone: "info" },
}

const priority = (type: string) => /IRCCS|UNIVERSIT|AZIENDA OSPEDALIERA|A\.O\./u.test(type.toUpperCase()) ? 0 : 1
const readable = (text: string) => text.toLocaleLowerCase("it").replace(/(^|[\s'(/-])(\p{L})/gu, (_, before, letter) => before + letter.toLocaleUpperCase("it"))

function nearest(hospitals: Hospital[], origin: [number, number] | undefined, regionCode: string | undefined) {
  const pool = regionCode ? hospitals.filter((row) => row.regionCode.startsWith(regionCode.padStart(2, "0"))) : hospitals
  return pool
    .map((row) => {
      const point = cityCoordinates(row.municipality)
      return { ...row, km: origin && point ? distanceKm(origin, point) : undefined }
    })
    .sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999) || priority(a.type) - priority(b.type) || a.name.localeCompare(b.name, "it"))
    .slice(0, 5)
}

function Centers({ hospitals, origin, regionCode, city }: {
  hospitals: Hospital[]; origin?: [number, number]; regionCode?: string; city?: string
}) {
  const list = nearest(hospitals, origin, regionCode)
  return list.length ? <CentresMap id="centri-catalogo" heading="Strutture pubbliche vicine" origin={origin} city={city}
    centres={list.map((row) => ({ id: row.id, name: readable(row.name), city: readable(row.municipality), region: row.province }))}
    note="Anagrafe del Ministero della Salute (2022). Il medico o l’ASL possono indicare la struttura abilitata per il singolo caso." /> : null
}

function ingredient(item: Molecule, status: IngredientProgress["status"]): IngredientProgress {
  const source = status === "AIFA_LISTED" ? sourceInfo["aifa-pa"]
    : item.emaStatus ? sourceInfo["ema-medicines"] : undefined
  return {
    inn: displayTitle(item.inn),
    status,
    emaDate: item.emaApproved ?? undefined,
    regulatoryNote: item.registers.length > 0 ? "Sono presenti riferimenti di monitoraggio AIFA. Verifica indicazione e criteri nella fonte ufficiale." : undefined,
    source: source && { label: source.label, href: source.url },
  }
}

export default function StatusSection({ resolution, hospitals, title, sheetId }: { resolution: Resolution; hospitals: Hospital[]; title: string; sheetId?: string }) {
  const { profile } = useApp()
  const specialist = profile?.kind === "professionista"
  const origin = profile?.kind === "cittadino" ? [profile.domicile.lat, profile.domicile.lng] as [number, number]
    : profile?.kind === "professionista" ? cityCoordinates(profile.order) : undefined
  const regionCode = profile?.kind === "cittadino" ? profile.domicile.regionCode : undefined
  const region = profile?.kind === "professionista" ? regions.find((item) => cityInRegion(profile.order, item)) : undefined
  const { primary, available, pending, other, trials } = resolution
  const info = caseInfo[primary]
  const Icon = info.icon
  const ingredients = [
    ...available.map((item) => ingredient(item, "AIFA_LISTED")),
    ...pending.map((item) => ingredient(item, "EMA_AUTHORISED_IT_UNVERIFIED")),
    ...other.map((item) => ingredient(item, "REGULATORY_UNVERIFIED")),
  ]
  const city = profile?.kind === "cittadino" ? profile.city : profile?.kind === "professionista" ? profile.order : undefined
  const result = useTrialReport(sheetId)
  const report = result.state === "ready" ? result.report : undefined
  const phases = Object.entries(trials.phases).sort(([a], [b]) => (phaseInfo[b as Phase]?.step ?? 0) - (phaseInfo[a as Phase]?.step ?? 0))
  const trialCities = trials.cities
    .map((row) => { const point = cityCoordinates(row.city); return { ...row, km: origin && point ? distanceKm(origin, point) : undefined } })
    .sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999) || b.count - a.count).slice(0, 5)

  return (
    <section className="status" aria-labelledby="titolo-stato">
      <header className={`status-head ${styles.regulatory}`} data-tone={info.tone}>
        <Icon aria-hidden="true" size={28} />
        <div>
          <span className={styles.regulatoryLabel}>Stato regolatorio</span>
          <h2 id="titolo-stato">{info.label}</h2>
          <p>{info.plain}</p>
        </div>
        <span className="badge">{specialist ? "Vista specialistica" : "Vista pubblica"}</span>
      </header>

      {ingredients.length > 0 && <IngredientProgressSection items={ingredients} specialist={specialist} origin={origin} region={region}
        showMatrix={resolution.type === "CONDITION"}
        heading={resolution.type === "CONDITION" ? "Principi attivi" : "Sviluppo clinico e regolatorio"} />}

      {primary !== "SSN_AVAILABLE" && report && <ResearchTimeline report={report} />}
      <Centers hospitals={hospitals} origin={origin} regionCode={regionCode} city={city} />

      {trials.total > 0 && (
        <article className="status-case">
          <h3><FlaskConical aria-hidden="true" size={20} />Ricerca clinica in Italia</h3>
          <p><strong>{trials.total} {trials.total === 1 ? "studio" : "studi"}</strong> con sedi italiane nei dati salvati del registro ClinicalTrials.gov.</p>
          <ul className="status-phases">
            {phases.map(([phase, count]) => (
              <li key={phase}><strong>{phaseInfo[phase as Phase]?.label ?? phase} · {count}</strong><span>{phaseInfo[phase as Phase]?.plain}</span></li>
            ))}
          </ul>
          {trialCities.length > 0 && (
            <div className="status-centers">
              <h4><MapPin aria-hidden="true" size={18} />Città con sedi di studio{origin ? ", dalla più vicina" : ""}</h4>
              <ul>{trialCities.map((row) => <li key={row.city}><strong>{readable(row.city)}</strong><span>{row.count} {row.count === 1 ? "studio" : "studi"}{row.km !== undefined && ` · circa ${row.km} km`}</span></li>)}</ul>
            </div>
          )}
          <p>{sheetId
            ? <Link className="link" href={`/cura?scheda=${sheetId}`}>Confronto con Francia, Germania, Spagna, Paesi Bassi e Belgio</Link>
            : <a className="link" href={sources.ctis.href} target="_blank" rel="noopener noreferrer">Mappa europea degli studi (CTIS)<ArrowUpRight aria-hidden="true" size={16} /></a>}</p>
          {specialist && <p className="fine">Identificativi NCT, fasi, stato delle sedi e centri sono nell’elenco «Studi nel registro pubblico» qui sotto, senza titoli né promotori.</p>}
          {!specialist && <Ask item={{ id: `stato-studi-${title}`, label: title, question: `Per ${title} ci sono studi clinici attivi in Italia: uno di questi può riguardare il mio caso? Chi può verificarlo con il centro?` }} />}
        </article>
      )}

      {primary === "REFERENCE_CENTERS_ONLY" && (
        <article className="status-case">
          <h3><Building2 aria-hidden="true" size={20} />Centri di riferimento e reti europee</h3>
          <p>Per le malattie rare esistono le <a href="https://health.ec.europa.eu/rare-diseases-and-european-reference-networks/european-reference-networks_en" target="_blank" rel="noopener noreferrer">Reti di riferimento europee (ERN)</a>. Hai diritto a curarti anche fuori regione o in un altro Paese dell’UE, con l’autorizzazione della tua ASL.</p>
          {specialist && <p>Riferimenti: reti ERN e <a href={sources.early.href} target="_blank" rel="noopener noreferrer">AIFA · accesso precoce</a>.</p>}
          {!specialist && <Ask item={{ id: `stato-centri-${title}`, label: title, question: `Per ${title} quale centro di riferimento o rete europea può seguirmi, anche fuori regione?` }} />}
        </article>
      )}
      {report && <CountryChart report={report} />}
    </section>
  )
}
