"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import { ArrowRight, Check, ClipboardCheck, HeartHandshake, IdCard, LogOut, Microscope, Route, ShieldCheck, Stethoscope, Users } from "lucide-react"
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

function Tile({ icon: Icon, label, value, detail, href, action }: { icon: LucideIcon; label: string; value: string; detail?: string; href: string; action: string }) {
  return (
    <Link className="dash-tile" href={href}>
      <span className="dash-tile-icon" aria-hidden="true"><Icon size={20} /></span>
      <span className="dash-tile-text">
        <small>{label}</small>
        <strong>{value}</strong>
        {detail && <span>{detail}</span>}
        <em>{action}<ArrowRight aria-hidden="true" size={15} /></em>
      </span>
    </Link>
  )
}

export default function Dashboard() {
  const { profile, setProfile, progress } = useApp()
  const router = useRouter()
  if (!profile) return null
  const citizen = profile.kind === "cittadino"
  const services = citizen ? citizenServices : proServices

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

      {!citizen && <section className="dash-tiles" aria-label="In sintesi">
          <Tile icon={ClipboardCheck} label="Riprendi la checklist"
            value={progress.checklist ? progress.checklist.title : "Nessuna checklist avviata"}
            detail={progress.checklist ? `${progress.checklist.done} passaggi su ${progress.checklist.total} completati` : "Legge 648, uso compassionevole, Fondo 5%"}
            href="/medico" action={progress.checklist ? "Riprendi" : "Avvia una checklist"} />
          <Tile icon={Microscope} label="Ultima voce consultata"
            value={progress.entry ? progress.entry.title : "Nessuna voce aperta"}
            detail={progress.entry ? "Catalogo clinico" : "ICD-11, Orphanet, AIFA, EMA"}
            href={progress.entry ? `/voce/${encodeURIComponent(progress.entry.id)}` : "/cura"} action={progress.entry ? "Torna alla voce" : "Apri il catalogo"} />
          <Tile icon={IdCard} label="Il tuo profilo" value={`Ordine di ${profile.order}`} detail={`Iscrizione ${profile.number} (di prova)`}
            href="/fonti" action="Fonti dei dati" />
      </section>}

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
