import Link from "next/link"
import { ArrowRight, Route, ShieldCheck, Stethoscope } from "lucide-react"
import { Listen } from "./ui"

const intro = "La distanza tra una cura e chi ne ha bisogno ha due facce. La prima: arrivare alla cura, tra studi clinici, centri, documenti e attese. La seconda: non perdersi online, dove sei annunci illeciti su dieci non vengono riconosciuti. Filo Verde ti accompagna in entrambe, insieme al tuo medico."

const stops = ["Ricerca", "Europa", "Italia", "Regione", "Tu"]

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="shell hero-grid">
          <div>
            <p className="kicker">Accanto al medico, mai al suo posto</p>
            <h1>La distanza dalla cura <em>ha due facce.</em></h1>
            <p className="lead">Arrivare alla cura, e non perdersi online. Filo Verde ti accompagna in entrambe, con fonti ufficiali e parole semplici.</p>
            <Listen text={intro} label="Ascolta la presentazione" />
          </div>
          <ol className="road" aria-label="Il percorso di una nuova cura, dalla ricerca a te">
            {stops.map((s, i) => <li key={s} style={{ "--i": i } as React.CSSProperties}><span aria-hidden="true" />{s}</li>)}
          </ol>
        </div>
      </section>

      <section className="shell doors" aria-label="Cosa vuoi fare">
        <Link href="/cura" className="door">
          <span className="door-icon" aria-hidden="true"><Route size={34} strokeWidth={1.7} /></span>
          <span className="door-text">
            <strong>Arrivare alla cura</strong>
            <span>Studi clinici aperti in Italia e in Europa, spiegati in parole semplici. Documenti e promemoria se ti curi lontano da casa.</span>
          </span>
          <ArrowRight className="door-arrow" aria-hidden="true" size={28} />
        </Link>
        <Link href="/online" className="door is-safe">
          <span className="door-icon" aria-hidden="true"><ShieldCheck size={34} strokeWidth={1.7} /></span>
          <span className="door-text">
            <strong>Comprare sicuro online</strong>
            <span>Controlla un sito o un annuncio prima di comprare. Allenati a riconoscere i segnali d’allarme.</span>
          </span>
          <ArrowRight className="door-arrow" aria-hidden="true" size={28} />
        </Link>
      </section>

      <section className="shell numbers" aria-label="Perché serve">
        <p><strong>393</strong><span>giorni, in media, perché un farmaco approvato in Europa arrivi in Italia</span></p>
        <p><strong>6 su 10</strong><span>annunci online illeciti non vengono riconosciuti</span></p>
        <p><strong>21</strong><span>sistemi sanitari regionali, con regole e sportelli diversi</span></p>
      </section>

      <section className="shell doctor-strip">
        <Stethoscope aria-hidden="true" size={28} strokeWidth={1.7} />
        <p><strong>Due viste, due esigenze.</strong> Pazienti e caregiver trovano orientamento pubblico e fonti. Per gli operatori sanitari c’è un’anteprima con procedure e riferimenti specialistici.</p>
        <Link className="button" href="/medico">Vista specialistica<ArrowRight aria-hidden="true" size={18} /></Link>
      </section>
    </>
  )
}
