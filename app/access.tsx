"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState, type FormEvent } from "react"
import { ArrowRight, CalendarCheck, ClipboardCheck, ClipboardList, Fingerprint, HeartHandshake, IdCard, LockKeyhole, MapPinned, Microscope, Stethoscope, Users, X } from "lucide-react"
import { useApp } from "./providers"

/* Identità e Ordini di prova: dati sintetici, dichiarati come tali. Nessuna credenziale reale. */
const demoCitizens = [
  { name: "Giulia Esposito", city: "Napoli", region: "Campania", domicile: { regionCode: "15", cap: "80138", lat: 40.8518, lng: 14.2681 } },
  { name: "Marco Bianchi", city: "Milano", region: "Lombardia", domicile: { regionCode: "03", cap: "20121", lat: 45.4642, lng: 9.19 } },
  { name: "Anna Ferri", city: "Bari", region: "Puglia", domicile: { regionCode: "16", cap: "70121", lat: 41.1171, lng: 16.8719 } },
  { name: "Elena Romano", city: "Roma", region: "Lazio", domicile: { regionCode: "12", cap: "00184", lat: 41.9028, lng: 12.4964 } },
]
const orders = ["Roma", "Milano", "Napoli", "Torino", "Bologna", "Firenze", "Bari", "Palermo", "Venezia"]

type Kind = "cittadino" | "professionista"

/**
 * Accesso simulato. Sulla home porta alla sezione del profilo; dentro una sezione riservata («stay»)
 * resta sulla pagina. «only» mostra un solo profilo quando la sezione è riservata a quello.
 */
export default function Access({ stay = false, only, title = "Come vuoi entrare?" }: { stay?: boolean; only?: Kind; title?: string }) {
  const { profile, setProfile } = useApp()
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<Kind>("cittadino")
  const [citizen, setCitizen] = useState(0)
  const [order, setOrder] = useState(orders[0])
  const [number, setNumber] = useState("")
  const [error, setError] = useState("")

  function open(next: Kind) {
    setKind(next)
    setError("")
    dialog.current?.showModal()
  }

  function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (kind === "cittadino") {
      setProfile({ kind, ...demoCitizens[citizen] })
      dialog.current?.close()
      if (!stay) router.push("/area")
      return
    }
    if (!/^\d{4,6}$/u.test(number)) {
      setError("Inserisci da 4 a 6 cifre. Nella simulazione ogni numero di questo formato è accettato.")
      return
    }
    setProfile({ kind, order, number })
    dialog.current?.close()
    if (!stay) router.push("/area")
  }

  function exit() {
    setProfile(null)
    router.push("/")
  }

  const profileLabel = profile?.kind === "cittadino" ? profile.name : profile && `professionista · Ordine di ${profile.order}`
  if (profile && !stay && !only) {
    return (
      <section id="accesso" className="access access-active" aria-labelledby="titolo-accesso">
        <h2 id="titolo-accesso" className="access-title">Il tuo profilo è attivo</h2>
        <p>Accesso simulato come {profileLabel}</p>
        <div className="row wrap">
          <Link className="button primary" href="/area">Vai alla mia area<ArrowRight aria-hidden="true" size={20} /></Link>
          <button type="button" className="button" onClick={exit}>Esci</button>
        </div>
      </section>
    )
  }

  return (
    <section id="accesso" className="access" aria-labelledby="titolo-accesso">
      <h2 id="titolo-accesso" className="access-title">{title}</h2>
      {profile && (
        <p className="access-signed">
          Accesso simulato come {profileLabel}
          <button type="button" onClick={exit}>Esci</button>
        </p>
      )}
      <div className={only ? "access-grid is-single" : "access-grid"}>
        {only !== "professionista" && <article className="access-card is-citizen">
          <span className="access-icon" aria-hidden="true"><Users size={34} /></span>
          <h3>Sono un cittadino</h3>
          <p>Paziente, familiare o caregiver.</p>
          <ul className="access-list">
            <li><Microscope aria-hidden="true" size={20} />Studi clinici aperti vicino a te</li>
            <li><MapPinned aria-hidden="true" size={20} />La tua ASL, documenti e scadenze</li>
            <li><ClipboardList aria-hidden="true" size={20} />Domande pronte per la visita</li>
          </ul>
          <button type="button" className="button primary" onClick={() => open("cittadino")}>
            <Fingerprint aria-hidden="true" size={20} />Entra con SPID o CIE
          </button>
        </article>}
        {only !== "cittadino" && <article className="access-card is-pro">
          <span className="access-icon" aria-hidden="true"><Stethoscope size={34} /></span>
          <h3>Sono un professionista sanitario</h3>
          <p>Medico, farmacista o operatore della struttura.</p>
          <ul className="access-list">
            <li><HeartHandshake aria-hidden="true" size={20} />Canali di accesso precoce</li>
            <li><ClipboardCheck aria-hidden="true" size={20} />Procedure e documenti AIFA</li>
            <li><CalendarCheck aria-hidden="true" size={20} />Checklist da spuntare e stampare</li>
          </ul>
          <button type="button" className="button lime" onClick={() => open("professionista")}>
            <IdCard aria-hidden="true" size={20} />Entra con il numero d’Ordine
          </button>
        </article>}
      </div>
      <p className="access-note"><LockKeyhole aria-hidden="true" size={16} />Accesso simulato per la demo: nessuna credenziale reale, nessun dato salvato. Il profilo resta solo su questo dispositivo finché non chiudi la pagina.</p>

      <dialog ref={dialog} className="access-dialog" aria-labelledby="titolo-dialogo">
        <form onSubmit={enter} className="stack">
          <div className="row-between">
            <h2 id="titolo-dialogo">{kind === "cittadino" ? "Identità digitale" : "Accesso professionista"}</h2>
            <button type="button" className="access-close" onClick={() => dialog.current?.close()} aria-label="Chiudi">
              <X aria-hidden="true" size={22} />
            </button>
          </div>
          <p className="notice">Simulazione: non c’è collegamento a SPID, CIE o agli albi. In un servizio reale l’accesso passerebbe dai sistemi ufficiali.</p>
          {kind === "cittadino" ? (
            <fieldset className="identity">
              <legend>Scegli un’identità di prova</legend>
              {demoCitizens.map((item, index) => (
                <label key={item.name} className="identity-option">
                  <input type="radio" name="identita" checked={citizen === index} onChange={() => setCitizen(index)} />
                  <span><strong>{item.name}</strong><small>{item.city} · {item.region}</small></span>
                </label>
              ))}
              <p className="fine">Condivideremmo solo nome, comune e regione, per mostrarti i centri vicini. Restano in memoria finché non chiudi la pagina.</p>
            </fieldset>
          ) : (
            <div className="stack">
              <label className="field" htmlFor="ordine">Ordine provinciale
                <select id="ordine" value={order} onChange={(event) => setOrder(event.target.value)}>
                  {orders.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="field" htmlFor="iscrizione">Numero di iscrizione (di prova)
                <input id="iscrizione" inputMode="numeric" autoComplete="off" maxLength={6} value={number} placeholder="Es. 12345"
                  aria-invalid={error ? true : undefined} aria-describedby={error ? "errore-iscrizione" : undefined}
                  onChange={(event) => { setNumber(event.target.value.replace(/\D/gu, "")); setError("") }} />
              </label>
              {error && <p id="errore-iscrizione" className="notice" role="alert">{error}</p>}
            </div>
          )}
          <button type="submit" className="button primary">Autorizza e continua<ArrowRight aria-hidden="true" size={20} /></button>
        </form>
      </dialog>
    </section>
  )
}
