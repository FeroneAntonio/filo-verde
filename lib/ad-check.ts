/**
 * Regole di orientamento per annunci, eseguite interamente nel browser.
 * La categoria è quella dichiarata nell'annuncio, come indicata dall'utente.
 */
export type ProductKind = "medicinale" | "integratore" | "incerto"
export type Level = "alto" | "medio" | "basso"
export type Signal = { id: string; level: Level; title: string; why: string; match: string }
export type AdResult = { level: Level | "nessuno"; signals: Signal[] }

type Rule = Omit<Signal, "match"> & { pattern: RegExp }

const bypassPrescription: Rule = {
  id: "ricetta", level: "alto", title: "L’annuncio promette di aggirare la ricetta",
  why: "Se il medicinale richiede la prescrizione, non può essere venduto online. Verifica il prodotto con un farmacista.",
  pattern: /\b(?:senza|niente|nessuna|no)\s+(?:ricett\w*|prescrizion\w*)|\b(?:ricetta|prescrizione)\s+non\s+(?:serve|necessaria|richiesta)/iu,
}

const prescriptionCategory: Rule = {
  id: "categorie", level: "alto", title: "Possibile medicinale soggetto a ricetta",
  why: "L’annuncio cita un tipo di prodotto che può richiedere la prescrizione. Le parole dell’annuncio non bastano per stabilire la categoria o il regime di vendita.",
  pattern: /\b(?:antibiotic[io]|anabolizzant[ei]|ansiolitic[io]|psicofarmac[io]|oppioid[ei]|steroid[ei]|sonnifer[io]|ormoni|obbligo di (?:ricetta|prescrizione) (?:aggirato|ignorato)|(?:farmaco|medicinale) con obbligo di (?:ricetta|prescrizione))\b/iu,
}

const therapeuticClaim: Rule = {
  id: "cura", level: "alto", title: "L’annuncio attribuisce all’integratore un effetto di cura",
  why: "Gli integratori sono alimenti e non hanno finalità terapeutiche. Per dubbi su sintomi o cure chiedi al medico o al farmacista.",
  pattern: /(?<!\bnon\s)\b(?:(?:cura(?:no)?|guarisc(?:e|ono)|tratta(?:no)?|elimina(?:no)?|previen[eo])\s+(?:(?:il|lo|la|le|i|gli|un[oa]?)\s+|l[’'])?(?:ansia|insonnia|diabet\w*|ipertension\w*|depression\w*|artrosi|infezion\w*|malatti\w*|tumor\w*|cancro|allergi\w*|covid|influenza|asma|colesterol\w*)|(?:cura|guarigione) definitiva|sostituisce\s+(?:la cura|la terapia|i farmaci|i medicinali|l[’']insulina)|(?:antibiotico|antivirale) naturale)\b/iu,
}

const commonRules: Rule[] = [
  { id: "privato", level: "alto", title: "Invito a spostarsi in chat privata",
    why: "Prima di un acquisto verifica identità e recapiti del venditore sul sito. In una chat privata può essere più difficile ricostruire l’ordine.",
    pattern: /\b(?:scrivimi|scrivici|contattami|in privato|messaggio privato|in direct|in dm|(?:ordin\w*|paga\w*|acquist\w*) (?:su|via|tramite) (?:whats\s?app|telegram|signal))\b/iu },
  { id: "pagamento", level: "alto", title: "Pagamento senza le protezioni di un normale acquisto",
    why: "Ricariche, carte regalo o criptovalute possono rendere più difficile contestare un pagamento. Verifica modalità di pagamento e condizioni di acquisto.",
    pattern: /\b(?:(?:con|via|tramite)\s+(?:ricarica|carta regalo|carte regalo|gift ?card|bitcoin|criptovalut[ae]|crypto|usdt)|(?:paga|pagamento)\s+in\s+(?:bitcoin|criptovalut[ae]|crypto|usdt))\b/iu },
  { id: "miracolo", level: "medio", title: "Promesse assolute",
    why: "Promesse di risultati certi, immediati o senza alcun effetto indesiderato meritano una verifica, qualunque sia il prodotto.",
    pattern: /\b(?:miracolos\w*|(?:risultat\w*|effett\w*|efficacia) garantit\w*|risultat\w* immediat\w*|senza effetti collaterali|100\s?%\s*(?:efficac\w*|sicur\w*))\b/iu },
  { id: "urgenza", level: "medio", title: "Ti mette fretta",
    why: "Prenditi il tempo di verificare prodotto e venditore prima di decidere.",
    pattern: /\b(?:solo oggi|ultim[ie] (?:pezzi|scorte|confezioni)|offerta limitata|affrettat\w*|scade (?:oggi|tra)|prima che finisca)\b/iu },
  { id: "sconto", level: "medio", title: "Sconto molto alto",
    why: "Uno sconto importante è un invito a verificare provenienza, venditore e condizioni dell’offerta.",
    pattern: /(?:-\s?|sconto\s+del\s+|sconto\s+)([5-9]\d)\s?%/iu },
  { id: "discreto", level: "medio", title: "Spedizione «anonima» o «discreta»",
    why: "Controlla che l’ordine identifichi il venditore e riporti recapiti e condizioni di consegna.",
    pattern: /\b(?:spedizion\w* (?:anonim\w*|discret\w*)|pacco (?:anonimo|discreto|neutro)|senza (?:controlli|dogana))\b/iu },
  { id: "estero", level: "basso", title: "Spedizione dall’estero",
    why: "Verifica da dove arriva il prodotto e chi lo vende. Per un medicinale contano anche le regole applicabili alla vendita online.",
    pattern: /\b(?:dall[’']?\s?estero|spedizione internazionale|spediamo dall|made in (?:india|china|cina))\b/iu },
]

const order: Record<Level, number> = { alto: 3, medio: 2, basso: 1 }

function activeRules(input: string, kind: ProductKind): Rule[] {
  const category = kind !== "integratore" && prescriptionCategory.pattern.test(input)
  const cure: Rule = kind === "integratore" ? therapeuticClaim : {
    ...therapeuticClaim, level: "medio", title: "Promessa di cura da verificare",
    why: "Una promessa di cura in un annuncio va verificata. Se il prodotto è un integratore, non può vantare effetti terapeutici.",
  }
  return [...(category ? [bypassPrescription, prescriptionCategory] : []), cure, ...commonRules]
}

export function checkAd(text: string, kind: ProductKind = "incerto"): AdResult {
  const input = text.slice(0, 2000)
  const signals = activeRules(input, kind).flatMap(({ pattern, ...signal }) => {
    const match = input.match(pattern)
    return match ? [{ ...signal, match: match[0] }] : []
  }).sort((a, b) => order[b.level] - order[a.level])
  return { level: signals[0]?.level ?? "nessuno", signals }
}

export type SignalSpan = { id: string; level: Level; start: number; end: number; match: string }

export function findSignalSpans(text: string, kind: ProductKind = "incerto"): SignalSpan[] {
  const input = text.slice(0, 2000)
  return activeRules(input, kind).flatMap(({ id, level, pattern }) =>
    Array.from(input.matchAll(new RegExp(pattern.source, pattern.flags + "g")), (match) => ({
      id, level, start: match.index, end: match.index + match[0].length, match: match[0],
    }))
  ).sort((a, b) => a.start - b.start)
}

export const levelLabel: Record<AdResult["level"], string> = {
  alto: "Segnali d’allarme importanti",
  medio: "Segnali che chiedono attenzione",
  basso: "Un segnale da verificare",
  nessuno: "Nessun segnale riconosciuto",
}
