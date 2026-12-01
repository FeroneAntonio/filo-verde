"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { BadgeCheck, CircleAlert, CloudOff, Gamepad2, Info, MessageSquareWarning, MousePointerClick, RotateCcw, ScanSearch, ShieldCheck, ShieldX, ThumbsDown, ThumbsUp, TriangleAlert } from "lucide-react"
import { checkAd, levelLabel, type AdResult, type ProductKind } from "@/lib/ad-check"
import { checkDomain, demoDomains, quiz, type DomainResult } from "@/lib/content"
import type { SourceId } from "@/lib/sources"
import { Listen, Source, Term } from "../ui"
import { Tabs } from "../tabs"

const tabs = [
  { id: "annuncio", label: "Controlla un annuncio", icon: <MessageSquareWarning aria-hidden="true" size={20} /> },
  { id: "sito", label: "Verifica un sito", icon: <ScanSearch aria-hidden="true" size={20} /> },
  { id: "allenati", label: "Allenati", icon: <Gamepad2 aria-hidden="true" size={20} /> },
] as const
type Tab = (typeof tabs)[number]["id"]

export default function Online() {
  const [tab, setTab] = useState<Tab>("annuncio")
  return (
    <div className="shell page">
      <p className="kicker">Comprare sicuro online</p>
      <h1>Prima di comprare, <em>un controllo.</em></h1>
      <p className="lead">In Italia i venditori autorizzati possono vendere online solo <Term name="Farmaco SOP/OTC">medicinali senza ricetta</Term>. Gli integratori alimentari seguono regole diverse. Qui puoi riconoscere segnali da verificare prima di acquistare.</p>

      <Tabs label="Strumenti" items={tabs} active={tab} onSelect={setTab}>
        {(id, active) => active && (id === "annuncio" ? <AdChecker /> : id === "sito" ? <SiteChecker /> : <Training />)}
      </Tabs>
    </div>
  )
}

const productLabels: Record<ProductKind, string> = {
  incerto: "Non è chiaro",
  medicinale: "Medicinale",
  integratore: "Integratore alimentare",
}

const productGuidance: Record<ProductKind, { next: string; sources: SourceId[] }> = {
  medicinale: {
    next: "Sulla pagina di vendita cerca il logo comune, apri la scheda del venditore sul sito del Ministero e confronta l’indirizzo. Per verificare se serve la ricetta, chiedi al farmacista.",
    sources: ["logo", "ministry"],
  },
  integratore: {
    next: "Leggi etichetta, ingredienti e avvertenze. Il logo dei medicinali non si usa su queste pagine. Il registro del Ministero elenca i prodotti notificati: l’iscrizione non equivale a un’approvazione né indica che il prodotto sia adatto a te. Se hai dubbi parlane con il medico o il farmacista.",
    sources: ["integratori", "registroIntegratori", "logo"],
  },
  incerto: {
    next: "Prima di acquistare, controlla il nome e la categoria dichiarata sulla confezione o chiedi al farmacista. Se è un medicinale, verifica il logo comune e l’elenco del Ministero. Se è un integratore, controlla etichetta e avvertenze.",
    sources: ["logo", "ministry", "integratori"],
  },
}

const examples = [
  { title: "Antibiotici in chat", kind: "medicinale", text: "Antibiotici senza ricetta, scrivimi in privato. Pagamento con ricarica." },
  { title: "Integratore con etichetta", kind: "integratore", text: "Integratore alimentare di vitamina C. Ingredienti e avvertenze in etichetta. Dati del rivenditore nella pagina Contatti." },
  { title: "Integratore che promette una cura", kind: "integratore", text: "Integratore miracoloso che guarisce l’ansia e l’insonnia, senza effetti collaterali." },
] as const

function AdChecker() {
  const [text, setText] = useState("")
  const [kind, setKind] = useState<ProductKind>("incerto")
  const [result, setResult] = useState<AdResult | null>(null)
  const tone = result?.level === "alto" ? "danger" : result?.level === "medio" ? "warn" : result?.level === "basso" ? "info" : "ok"
  const guidance = productGuidance[kind]
  const spoken = result ? `${levelLabel[result.level]}. ${result.signals.map((signal) => `${signal.title}. ${signal.why}`).join(" ")} ${guidance.next}` : ""
  return (
    <div className="stack">
      <form className="card" onSubmit={(event) => { event.preventDefault(); setResult(checkAd(text, kind)) }}>
        <label className="field" htmlFor="tipo-prodotto">Come si presenta il prodotto?
          <select id="tipo-prodotto" value={kind} aria-describedby="aiuto-tipo-prodotto"
            onChange={(event) => { setKind(event.target.value as ProductKind); setResult(null) }}>
            {Object.entries(productLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <p id="aiuto-tipo-prodotto" className="fine">Usa la categoria indicata nell’annuncio o sulla confezione. Le parole «capsule» e «dimagrante» da sole non bastano.</p>
        <label className="field" htmlFor="annuncio">Incolla il testo di un annuncio, un post o un messaggio
          <textarea id="annuncio" rows={4} maxLength={2000} value={text} onChange={(e) => { setText(e.target.value); setResult(null) }} placeholder="Es. «Farmaco dimagrante senza ricetta, scrivimi in privato…»" />
        </label>
        <p className="privacy-note">Il controllo avviene sul tuo dispositivo: il testo non viene inviato né salvato.</p>
        <div className="row wrap">
          <button className="button primary" type="submit" disabled={!text.trim()}><ScanSearch aria-hidden="true" size={20} />Controlla</button>
          <span className="fine">Prova con un esempio:</span>
          {examples.map((example) => <button key={example.title} type="button" className="chip" onClick={() => {
            setKind(example.kind)
            setText(example.text)
            setResult(checkAd(example.text, example.kind))
          }}>{example.title}</button>)}
        </div>
      </form>

      <div role="status">
        {result && (
          <section className="result" data-tone={tone}>
            <div className="row-between">
              <h2>{result.level === "alto" ? <ShieldX aria-hidden="true" size={28} /> : result.level === "nessuno" ? <ShieldCheck aria-hidden="true" size={28} /> : <TriangleAlert aria-hidden="true" size={28} />}{levelLabel[result.level]}</h2>
              <Listen text={spoken} />
            </div>
            {result.signals.length > 0 ? (
              <ul className="signals">
                {result.signals.map((s, i) => (
                  <li key={s.id} data-level={s.level} style={{ "--i": i } as CSSProperties}>
                    <strong>{s.title}</strong>
                    <span className="quote">«{s.match}»</span>
                    <p>{s.why}</p>
                  </li>
                ))}
              </ul>
            ) : <p>Il testo non contiene i segnali cercati. Prima di acquistare, verifica il prodotto e il venditore.</p>}
            <p className="next">{guidance.next}</p>
            <div className="sources">{guidance.sources.map((id) => <Source key={id} id={id} />)}</div>
          </section>
        )}
      </div>
    </div>
  )
}

const domainText: Record<DomainResult, { tone: string; icon: typeof Info; title: string; text: string }> = {
  match: { tone: "ok", icon: ShieldCheck, title: "Risulta nell’elenco ufficiale (simulato)", text: "Il dominio coincide con una voce dell’elenco dimostrativo. Ricorda: online si vendono solo medicinali senza ricetta." },
  absent: { tone: "warn", icon: ShieldX, title: "Non risulta nell’elenco ufficiale (simulato)", text: "Non è un giudizio sul sito: prima di comprare controlla il logo comune e chiedi al farmacista." },
  unavailable: { tone: "info", icon: CloudOff, title: "Fonte non raggiungibile", text: "Senza la fonte ufficiale non diamo esiti. Riprova più tardi o consulta direttamente il Ministero." },
  unsupported: { tone: "info", icon: Info, title: "Dominio fuori dalla demo", text: "Nella demo verifichiamo solo siti simulati, per non esprimere giudizi su siti reali. Per un sito reale usa l’elenco del Ministero qui sotto." },
  invalid: { tone: "warn", icon: CircleAlert, title: "Indirizzo non valido", text: "Scrivi un indirizzo come farmacia-demo.test." },
}

function SiteChecker() {
  const [domain, setDomain] = useState("")
  const [result, setResult] = useState<DomainResult | null>(null)
  const shown = result && domainText[result]
  return (
    <div className="stack">
      <form className="card" onSubmit={(e) => { e.preventDefault(); setResult(checkDomain(domain)) }}>
        <p>Questa verifica riguarda i siti che vendono medicinali senza ricetta. Il logo comune si usa sulle pagine di vendita di quei medicinali.</p>
        <label className="field" htmlFor="dominio">Indirizzo del sito
          <input id="dominio" value={domain} maxLength={512} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="farmacia-demo.test" onChange={(e) => { setDomain(e.target.value); setResult(null) }} />
        </label>
        <div className="row wrap">
          <button className="button primary" type="submit"><ScanSearch aria-hidden="true" size={20} />Verifica</button>
          {demoDomains.map((d) => <button key={d} type="button" className="chip" onClick={() => { setDomain(d); setResult(checkDomain(d)) }}>{d}</button>)}
        </div>
      </form>
      <div role="status">{shown && <section className="result" data-tone={shown.tone}><h2><shown.icon aria-hidden="true" size={28} />{shown.title}</h2><p>{shown.text}</p></section>}</div>
      <ol className="info-cards three">
        {[
          { icon: BadgeCheck, title: "1. Cerca il logo comune", text: "I venditori autorizzati lo mostrano sulle pagine dove vendono medicinali senza ricetta." },
          { icon: MousePointerClick, title: "2. Cliccalo", text: "Deve aprire la scheda del venditore sul sito del Ministero della Salute." },
          { icon: ScanSearch, title: "3. Confronta l’indirizzo", text: "L’indirizzo del sito deve coincidere con quello della scheda ufficiale." },
        ].map(({ icon: Icon, title, text }) => <li key={title}><Icon aria-hidden="true" size={26} /><h3>{title}</h3><p>{text}</p></li>)}
      </ol>
      <div className="sources"><Source id="ministry" /><Source id="logo" /><Source id="dlgs17" /></div>
    </div>
  )
}

function Training() {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const heading = useRef<HTMLHeadingElement | HTMLParagraphElement>(null)
  const focusOnUpdate = useRef(false)
  const item = quiz[index]
  const finished = index >= quiz.length

  useEffect(() => {
    if (focusOnUpdate.current) {
      focusOnUpdate.current = false
      heading.current?.focus()
    }
  }, [answer, index])

  function choose(value: boolean) {
    focusOnUpdate.current = true
    setAnswer(value)
    if (value === item.risky) setScore((previous) => previous + 1)
  }

  if (finished) {
    return (
      <section className="result" data-tone={score >= 5 ? "ok" : "info"}>
        <h2 ref={(node) => { heading.current = node }} tabIndex={-1}><BadgeCheck aria-hidden="true" size={28} />Hai riconosciuto {score} annunci su {quiz.length}</h2>
        <p>{score >= 5 ? "Ottimo occhio. Condividi l’allenamento con chi in famiglia compra online." : "I segnali sono facili da non vedere: per questo esiste questo allenamento. Riprova!"}</p>
        <button type="button" className="button primary" onClick={() => { focusOnUpdate.current = true; setIndex(0); setScore(0); setAnswer(null) }}><RotateCcw aria-hidden="true" size={20} />Ricomincia</button>
        <div className="sources"><Source id="fakes" /></div>
      </section>
    )
  }

  const correct = answer !== null && answer === item.risky
  const signals = checkAd(item.text, item.kind).signals
  return (
    <div className="stack">
      <p className="row-between" ref={answer === null ? (node) => { heading.current = node } : undefined} tabIndex={-1}><span className="kicker">Annuncio {index + 1} di {quiz.length} · simulato</span><span className="progress-pill">Punteggio {score}</span></p>
      <article className="ad" aria-label={`Annuncio simulato: ${item.channel}`}>
        <span className="ad-channel">{item.channel} · {productLabels[item.kind]}</span>
        <p>{item.text}</p>
        <Listen text={item.text} />
      </article>
      {answer === null ? (
        <div className="answer-row">
          <p className="answer-q">Ci sono segnali d’allarme?</p>
          <button type="button" className="button danger" onClick={() => choose(true)}><ThumbsDown aria-hidden="true" size={22} />Sì, vedo segnali</button>
          <button type="button" className="button ok" onClick={() => choose(false)}><ThumbsUp aria-hidden="true" size={22} />Non ne vedo</button>
        </div>
      ) : (
        <section className="result" data-tone={correct ? "ok" : "warn"} role="status">
          <h2 ref={(node) => { heading.current = node }} tabIndex={-1}>{correct ? "Giusto!" : "Attenzione"}</h2>
          <p>{item.lesson}</p>
          {signals.length > 0 && <ul className="tags">{signals.map((s) => <li key={s.id}>{s.title}</li>)}</ul>}
          <button type="button" className="button primary" onClick={() => { focusOnUpdate.current = true; setIndex(index + 1); setAnswer(null) }}>{index + 1 < quiz.length ? "Prossimo annuncio" : "Vedi il risultato"}</button>
        </section>
      )}
    </div>
  )
}
