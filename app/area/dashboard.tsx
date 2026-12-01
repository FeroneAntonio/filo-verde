"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { ArrowRight, Check, ClipboardList, HeartHandshake, LogOut, Microscope, Route, ShieldCheck, Stethoscope, Users } from "lucide-react"
import { DataSource } from "../data-source"
import { useApp } from "../providers"

type Service = { href: string; icon: LucideIcon; title: string; text: string; items: string[] }

// Due servizi per profilo, come le due sfide del bando: niente scorciatoie che duplicano le sezioni.
const citizenServices: Service[] = [
  { href: "/cura", icon: Route, title: "Percorso di cura", text: "Dalla patologia agli studi aperti, fino alla visita.",
    items: ["Schede in parole semplici e studi clinici aperti", "La tua ASL, documenti e promemoria delle scadenze", "Domande per il medico in un PDF pronto"] },
  { href: "/online", icon: ShieldCheck, title: "Farmaci online sicuri", text: "Prima di comprare medicinali o integratori, un controllo.",
    items: ["Controlla il testo di un annuncio", "Verifica un sito nel registro ufficiale", "Allenati a riconoscere i segnali"] },
]

const proServices: Service[] = [
  { href: "/medico", icon: HeartHandshake, title: "Accesso precoce", text: "I tre canali legali, passo per passo.",
    items: ["Legge 648/1996", "Uso compassionevole", "Fondo AIFA 5%: documenti e contatti"] },
  { href: "/cura", icon: Microscope, title: "Catalogo clinico e studi", text: "Classificazioni, nomenclature e studi con sedi in Italia.",
    items: ["ICD-11, Orphanet, Istat", "Principi attivi AIFA e nomenclatura EMA", "Studi in reclutamento con stato delle sedi"] },
]

export default function Dashboard({ trials, trialsDate }: { trials: number; trialsDate: string }) {
  const { profile, setProfile, sheet } = useApp()
  const router = useRouter()
  if (!profile) return null
  const citizen = profile.kind === "cittadino"
  const services = citizen ? citizenServices : proServices
  const count = sheet.length

  return (
    <div className="shell page dash">
      <header className="dash-head">
        <span className={citizen ? "access-icon dash-avatar is-citizen" : "access-icon dash-avatar is-pro"} aria-hidden="true">
          {citizen ? <Users size={30} /> : <Stethoscope size={30} />}
        </span>
        <div>
          <h1>{citizen ? `Ciao ${profile.name.split(" ")[0]}` : "La tua area professionale"}</h1>
          <p className="lead">{citizen
            ? `${profile.city}, ${profile.region} · accesso simulato con identità di prova`
            : `Ordine di ${profile.order} · iscrizione ${profile.number} (di prova)`}</p>
        </div>
        <button type="button" className="button" onClick={() => { setProfile(null); router.push("/") }}>
          <LogOut aria-hidden="true" size={18} />Esci
        </button>
      </header>

      <section className="dash-stats" aria-label="In sintesi">
        {citizen && (
          <Link className="dash-stat" href="/scheda">
            <ClipboardList aria-hidden="true" size={24} />
            <strong>{count}</strong>
            <span>{count === 1 ? "domanda nella tua scheda" : "domande nella tua scheda"}</span>
            <em>Apri e scarica il PDF<ArrowRight aria-hidden="true" size={16} /></em>
          </Link>
        )}
        <div className="dash-stat">
          <Microscope aria-hidden="true" size={24} />
          <strong>{trials.toLocaleString("it-IT")}</strong>
          <span>studi in reclutamento con sedi in Italia</span>
          <DataSource name="ClinicalTrials.gov" href="https://clinicaltrials.gov/" date={`dati del ${trialsDate}`} />
        </div>
        <div className="dash-stat">
          <HeartHandshake aria-hidden="true" size={24} />
          <strong>393 giorni</strong>
          <span>in media dall’ok europeo alla disponibilità in Italia</span>
          <DataSource name="EFPIA · Patients W.A.I.T. 2025" href="https://www.efpia.eu/media/mnfdwzax/efpia-patients-wait-indicator-2025.pdf" />
        </div>
      </section>

      <section className="stack" aria-labelledby="titolo-servizi">
        <h2 id="titolo-servizi" className="section-h">I tuoi servizi</h2>
        <ul className="dash-services">
          {services.map(({ href, icon: Icon, title, text, items }) => (
            <li key={href}>
              <Link className="dash-card" href={href}>
                <span className="dash-card-icon" aria-hidden="true"><Icon size={30} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <ul className="dash-list">{items.map((item) => <li key={item}><Check aria-hidden="true" size={18} />{item}</li>)}</ul>
                <span className="dash-more" aria-hidden="true">Entra<ArrowRight size={18} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="safety"><strong>In emergenza chiama il <a href="tel:112">112</a>.</strong> Filo Verde orienta e non sostituisce il medico, il farmacista o i servizi del SSN.</p>
    </div>
  )
}
