"use client"

import Link from "next/link"
import { ArrowUpRight, Building2, CircleCheck, Clock, FlaskConical, Hospital as HospitalIcon, MapPin } from "lucide-react"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import { displayTitle } from "@/lib/catalog-types"
import type { CaseKey, Hospital, Molecule, Resolution } from "@/lib/regulatory"
import { phaseInfo, type Phase } from "@/lib/trials"
import { sources } from "@/lib/sources"
import { useApp } from "@/app/providers"
import { Ask } from "@/app/ui"

const caseInfo: Record<CaseKey, { label: string; plain: string; icon: typeof CircleCheck; tone: string }> = {
  SSN_AVAILABLE: { label: "Presente in Italia", plain: "Nei registri ufficiali risultano principi attivi già presenti nelle liste AIFA.", icon: CircleCheck, tone: "ok" },
  EMA_APPROVED_PENDING_IT: { label: "Approvato in Europa, in attesa in Italia", plain: "Autorizzato dall’Agenzia europea, non ancora nelle liste AIFA consultate.", icon: Clock, tone: "warn" },
  CLINICAL_TRIAL_ONLY: { label: "Ricerca clinica in corso", plain: "Non risultano farmaci autorizzati collegati: ci sono studi clinici attivi.", icon: FlaskConical, tone: "info" },
  REFERENCE_CENTERS_ONLY: { label: "Centri di riferimento", plain: "Non risultano farmaci autorizzati né studi attivi collegati: il punto di partenza sono i centri specialistici.", icon: HospitalIcon, tone: "info" },
}

const disclaimer = "Elenco puramente informativo dello stato regolatorio. Non costituisce suggerimento terapeutico né confronto tra trattamenti: la scelta della terapia spetta esclusivamente al medico specialista."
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

function Centers({ hospitals, origin, regionCode, title }: { hospitals: Hospital[]; origin?: [number, number]; regionCode?: string; title: string }) {
  const list = nearest(hospitals, origin, regionCode)
  if (!list.length) return null
  return (
    <div className="status-centers">
      <h4><MapPin aria-hidden="true" size={18} />{title}</h4>
      <ul>
        {list.map((row) => (
          <li key={row.id}>
            <strong>{readable(row.name)}</strong>
            <span>{readable(row.municipality)} ({row.province}){row.km !== undefined && ` · circa ${row.km} km`}</span>
          </li>
        ))}
      </ul>
      <p className="fine">Strutture pubbliche di ricovero (Ministero della Salute, anagrafe 2022). Distanze in linea d’aria, indicative. Quale centro è abilitato per il tuo caso lo indicano il medico o la tua ASL.</p>
    </div>
  )
}

function MoleculeList({ items, specialist }: { items: Molecule[]; specialist: boolean }) {
  if (specialist) {
    return (
      <div className="status-table" role="region" aria-label="Dettaglio regolatorio" tabIndex={0}>
        <table>
          <thead><tr><th scope="col">Principio attivo (INN)</th><th scope="col">ATC</th><th scope="col">EMA</th><th scope="col">Registri AIFA</th><th scope="col">Legge 648</th></tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.inn}>
                <th scope="row">{displayTitle(item.inn)}</th>
                <td>{item.atc ?? "—"}</td>
                <td>{item.emaStatus === "Authorised" ? `Autorizzato${item.emaApproved ? ` · ${item.emaApproved}` : ""}` : item.emaStatus ?? "—"}</td>
                <td>{item.registers.length ? item.registers.map((row) => `${row.type} ${row.status}: ${readable(row.indication)}`).join("; ") : "—"}</td>
                <td>{item.law648 ? `Sì · ${item.law648}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  return <ul className="status-molecules">{items.map((item) => <li key={item.inn}>{displayTitle(item.inn)}</li>)}</ul>
}

export default function StatusSection({ resolution, hospitals, title, sheetId }: { resolution: Resolution; hospitals: Hospital[]; title: string; sheetId?: string }) {
  const { profile } = useApp()
  const specialist = profile?.kind === "professionista"
  const origin = profile?.kind === "cittadino" ? [profile.domicile.lat, profile.domicile.lng] as [number, number]
    : profile?.kind === "professionista" ? cityCoordinates(profile.order) : undefined
  const regionCode = profile?.kind === "cittadino" ? profile.domicile.regionCode : undefined
  const { primary, available, pending, other, trials } = resolution
  const info = caseInfo[primary]
  const Icon = info.icon
  const condition = resolution.type === "CONDITION"
  const listTitle = "Principi attivi (INN) associati a questa indicazione nei registri ufficiali EMA / AIFA"
  const centersTitle = profile?.kind === "cittadino" ? `Centri vicini a ${profile.city}` : "Centri di riferimento"
  const phases = Object.entries(trials.phases).sort(([a], [b]) => (phaseInfo[b as Phase]?.step ?? 0) - (phaseInfo[a as Phase]?.step ?? 0))
  const trialCities = trials.cities
    .map((row) => { const point = cityCoordinates(row.city); return { ...row, km: origin && point ? distanceKm(origin, point) : undefined } })
    .sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999) || b.count - a.count).slice(0, 5)

  return (
    <section className="status" aria-labelledby="titolo-stato">
      <header className="status-head" data-tone={info.tone}>
        <Icon aria-hidden="true" size={28} />
        <div>
          <h2 id="titolo-stato">{info.label}</h2>
          <p>{info.plain}</p>
        </div>
        <span className="badge">{specialist ? "Vista specialistica" : "Vista pubblica"}</span>
      </header>

      {available.length > 0 && (
        <article className="status-case">
          <h3><CircleCheck aria-hidden="true" size={20} />Presenti nelle liste AIFA</h3>
          {condition && <p className="status-list-title">{listTitle}</p>}
          <p className="fine">{disclaimer}</p>
          <MoleculeList items={available} specialist={specialist} />
          {!specialist && <p className="hint">Il recepimento nel prontuario della tua regione non è nel catalogo: verificalo con il centro o con la tua ASL.</p>}
          {!specialist && <Centers hospitals={hospitals} origin={origin} regionCode={regionCode} title={centersTitle} />}
          {!specialist && <Ask item={{ id: `stato-ssn-${title}`, label: title, question: `Ho visto nei registri ufficiali che per ${title} esistono principi attivi presenti nelle liste AIFA: qual è il percorso indicato per il mio caso?` }} />}
        </article>
      )}

      {pending.length > 0 && (
        <article className="status-case">
          <h3><Clock aria-hidden="true" size={20} />Approvati in Europa, non ancora nelle liste AIFA</h3>
          {condition && <p className="status-list-title">{listTitle}</p>}
          <p className="fine">{disclaimer}</p>
          <MoleculeList items={pending} specialist={specialist} />
          {specialist ? (
            <div className="status-actions">
              <p>Canali di accesso precoce da valutare: Legge 648/1996, uso compassionevole, Fondo AIFA 5%.</p>
              <Link className="button primary" href="/medico">Apri le checklist operative</Link>
            </div>
          ) : <>
            <p>Per i medicinali autorizzati nel 2021–2024, il tempo mediano dall’autorizzazione europea alla disponibilità in Italia è stato di <strong>393 giorni</strong>. Nel frattempo esistono <strong>canali legali di accesso anticipato</strong> che solo il medico può attivare. <a href={sources.efpia.href} target="_blank" rel="noopener noreferrer">Fonte: EFPIA · W.A.I.T. 2025</a></p>
            <Centers hospitals={hospitals} origin={origin} regionCode={regionCode} title={`Dove chiedere una valutazione · ${centersTitle.toLowerCase()}`} />
            <Ask item={{ id: `stato-attesa-${title}`, label: title, question: `Ho visto nei registri ufficiali che per ${title} esistono opzioni approvate in Europa ma non ancora in Italia: esistono canali di accesso anticipato applicabili al mio caso?` }} />
          </>}
        </article>
      )}

      {other.length > 0 && (
        <article className="status-case">
          <h3><FlaskConical aria-hidden="true" size={20} />Stato dichiarato da EMA</h3>
          <p>{displayTitle(other[0].inn)}: {other[0].emaStatus ?? "non autorizzato"}. Non risulta nelle liste AIFA consultate.</p>
        </article>
      )}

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
          {!specialist && <Centers hospitals={hospitals} origin={origin} regionCode={regionCode} title={centersTitle} />}
          {specialist && <p>Riferimenti: reti ERN e <a href={sources.early.href} target="_blank" rel="noopener noreferrer">AIFA · accesso precoce</a>.</p>}
          {!specialist && <Ask item={{ id: `stato-centri-${title}`, label: title, question: `Per ${title} quale centro di riferimento o rete europea può seguirmi, anche fuori regione?` }} />}
        </article>
      )}
    </section>
  )
}
