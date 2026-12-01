import Link from "next/link"
import { ArrowRight, BadgeCheck, ClipboardList, CookieIcon, Luggage, Search, ShieldCheck, Stethoscope, UserX } from "lucide-react"
import { trialSnapshotSummary } from "@/lib/catalog"
import { consulted, sources } from "@/lib/sources"
import { CountUp } from "./count-up"
import Access from "./access"
import { DataSource } from "./data-source"
import JourneyMap from "./journey-map"
import { Listen } from "./ui"

const intro = "Filo Verde ti aiuta in due momenti. Quando cerchi una cura: studi clinici, centri, documenti e scadenze. Quando compri online: i segnali da controllare prima di acquistare. Usa solo fonti pubbliche ufficiali e non sostituisce il medico."

const services = [
  { href: "/cura", icon: Search, title: "Cerca una patologia", text: "Schede in parole semplici, classificazioni ufficiali e studi clinici aperti in Italia, con la fonte di ogni dato.", featured: true },
  { href: "/cura?scheda=diabete-1&sezione=viaggio", icon: Luggage, title: "Curarsi lontano da casa", text: "Trova la tua ASL, prepara i documenti e crea un promemoria per le scadenze." },
  { href: "/online", icon: ShieldCheck, title: "Acquisti sicuri", text: "Controlla un annuncio o un sito prima di comprare medicinali o integratori." },
  { href: "/scheda", icon: ClipboardList, title: "Prepara la visita", text: "Raccogli le domande per il medico e stampale su un foglio." },
  { href: "/medico", icon: Stethoscope, title: "Area professionisti", text: "I tre canali legali di accesso precoce, con passaggi e documenti." },
]

export default function Home() {
  const trials = trialSnapshotSummary()
  const trialDate = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(trials.date))
  return (
    <>
      <section className="hero" aria-labelledby="titolo-home">
        <div className="shell hero-intro">
          <h1 id="titolo-home">Il filo che ti accompagna <em>fino alla cura.</em></h1>
          <p className="lead">Studi clinici, centri, documenti e acquisti online spiegati in parole semplici. Solo fonti pubbliche ufficiali.</p>
          <div className="hero-meta">
            <Listen text={intro} label="Ascolta la presentazione" />
            <ul className="trust" aria-label="Garanzie">
              <li><UserX aria-hidden="true" size={18} />Nessuna registrazione obbligatoria</li>
              <li><CookieIcon aria-hidden="true" size={18} />Nessun cookie</li>
              <li><BadgeCheck aria-hidden="true" size={18} />Fonti ufficiali con data</li>
            </ul>
          </div>
        </div>
        <div className="shell">
          <Access />
        </div>
        <div className="shell route">
          <div className="route-head">
            <h2 className="section-h">Dalla ricerca fino a te</h2>
            <p>Tocca una tappa per sapere chi decide e quanto tempo serve.</p>
          </div>
          <JourneyMap />
        </div>
      </section>

      <section className="shell section" aria-labelledby="titolo-servizi">
        <div className="section-intro reveal">
          <h2 id="titolo-servizi" className="section-h">Cosa puoi fare</h2>
          <p className="lead">Scegli da dove partire. Ogni servizio è gratuito e non chiede dati personali.</p>
        </div>
        <ul className="services">
          {services.map(({ href, icon: Icon, title, text, featured }) => (
            <li key={href} className="reveal">
              <Link className={featured ? "service featured" : "service"} href={href}>
                <span className="door-icon" aria-hidden="true"><Icon size={26} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="service-more" aria-hidden="true">Apri<ArrowRight size={18} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell section" aria-labelledby="titolo-numeri">
        <div className="section-intro reveal">
          <h2 id="titolo-numeri" className="section-h">La distanza dalla cura, in numeri</h2>
        </div>
        <div className="numbers">
          <figure className="reveal">
            <strong><CountUp value={393} /> giorni</strong>
            <figcaption>
              <span>in media tra l’autorizzazione europea di un medicinale e la sua disponibilità in Italia.</span>
              <DataSource name="EFPIA · Patients W.A.I.T. Indicator 2025" href={sources.efpia.href} date={`consultata il ${consulted}`} />
            </figcaption>
          </figure>
          <figure className="reveal">
            <strong><CountUp value={6} /> su 10</strong>
            <figcaption>
              <span>annunci online illeciti di medicinali non vengono riconosciuti da chi li legge.</span>
              <DataSource name="AIFA" href={sources.fakes.href} date={`consultata il ${consulted}`} />
            </figcaption>
          </figure>
          <figure className="reveal">
            <strong><CountUp value={trials.total} /></strong>
            <figcaption>
              <span>studi clinici in reclutamento con almeno una sede in Italia.</span>
              <DataSource name="ClinicalTrials.gov" href="https://clinicaltrials.gov/" date={`dati del ${trialDate}`} />
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="shell doctor-strip reveal" aria-label="Area professionisti">
        <Stethoscope aria-hidden="true" size={34} />
        <p><strong>Sei un medico o un operatore sanitario?</strong> Trovi i canali legali di accesso precoce con passaggi da spuntare, documenti e contatti.</p>
        <Link className="button lime" href="/medico">Vai all’area professionisti<ArrowRight aria-hidden="true" size={18} /></Link>
      </section>

      <p className="shell safety"><strong>In emergenza chiama il <a href="tel:112">112</a>.</strong> Filo Verde orienta e non sostituisce il medico, il farmacista o i servizi del SSN.</p>
    </>
  )
}
