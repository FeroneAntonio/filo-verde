/**
 * Motore di segnali d'allarme per annunci e messaggi che vendono medicinali.
 * Regole deterministiche e spiegabili, eseguite nel browser: il testo non viene inviato né salvato.
 * Non giudica il venditore: elenca i segnali trovati e indica come verificare sulle fonti ufficiali.
 */
export type Level = "alto" | "medio" | "basso"
export type Signal = { id: string; level: Level; title: string; why: string; match: string }
export type AdResult = { level: Level | "nessuno"; signals: Signal[] }

type Rule = { id: string; level: Level; title: string; why: string; pattern: RegExp }

const rules: Rule[] = [
  { id: "ricetta", level: "alto", title: "Promette medicinali senza ricetta",
    why: "In Italia online si possono vendere solo medicinali senza obbligo di prescrizione. Chi offre farmaci da ricetta senza ricetta non è un canale legale.",
    pattern: /\b(senza|niente|nessuna|no)\s+(ricett\w*|prescrizion\w*)|\bricetta\s+non\s+(serve|necessaria|richiesta)/iu },
  { id: "privato", level: "alto", title: "Si compra in chat privata",
    why: "Le farmacie autorizzate vendono dal proprio sito, con il logo comune. Ordini via chat o messaggi diretti sono un segnale tipico dei canali illegali.",
    pattern: /\b(whats\s?app|telegram|signal|scrivimi|scrivici|in privato|messaggio privato|direct|\bdm\b|contattami)\b/iu },
  { id: "pagamento", level: "alto", title: "Pagamento difficile da tracciare",
    why: "Ricariche, carte regalo e criptovalute non offrono tutele. Un venditore autorizzato usa pagamenti tracciabili.",
    pattern: /\b(ricaric\w+|carta prepagata|gift ?card|carte? regalo|buon\w* regalo|bitcoin|cripto\w*|crypto\w*|usdt|bonifico anticipato)\b/iu },
  { id: "categorie", level: "alto", title: "Prodotti che di solito richiedono ricetta",
    why: "Dimagranti, ormoni, antibiotici o farmaci per l’umore e il sonno richiedono di solito la prescrizione: non dovrebbero essere venduti liberamente online.",
    pattern: /\b(dimagrant\w*|perdi(re)? (peso|chili)|anabolizzant\w*|steroid\w*|ormon\w*|antibiotic\w*|ansiolitic\w*|sonnifer\w*|psicofarmac\w*|oppioid\w*|disfunzione erettile)\b/iu },
  { id: "miracolo", level: "medio", title: "Promesse troppo belle",
    why: "Nessun medicinale è «miracoloso» o «senza effetti collaterali». Promesse assolute sono tipiche degli annunci ingannevoli.",
    pattern: /\b(miracolos\w*|garantit\w*|risultat\w* immediat\w*|senza effetti collaterali|100\s?%\s*(natural\w*|efficac\w*|sicur\w*)|cura definitiva|guarisc\w*)\b/iu },
  { id: "urgenza", level: "medio", title: "Ti mette fretta",
    why: "«Solo oggi», «ultimi pezzi»: la fretta serve a non farti verificare. Prenditi il tempo di controllare.",
    pattern: /\b(solo oggi|ultim[ie] (pezzi|scorte|confezioni)|offerta limitata|affrettat\w*|scade (oggi|tra)|prima che finisca)\b/iu },
  { id: "sconto", level: "medio", title: "Sconto fuori misura",
    why: "Prezzi molto più bassi del normale possono indicare prodotti contraffatti o di provenienza sconosciuta.",
    pattern: /(-\s?|sconto\s+del\s+|sconto\s+)([5-9]\d)\s?%/iu },
  { id: "discreto", level: "medio", title: "Spedizione «anonima» o «discreta»",
    why: "L’insistenza sulla discrezione serve spesso a evitare i controlli. Una farmacia autorizzata spedisce normalmente, con dati del venditore.",
    pattern: /\b(spedizion\w* (anonim\w*|discret\w*)|pacco (anonimo|discreto|neutro)|senza (controlli|dogana))\b/iu },
  { id: "estero", level: "basso", title: "Spedito dall’estero",
    why: "Non è un divieto in sé, ma rende più difficile sapere da dove arriva il prodotto. Verifica il venditore sull’elenco del Ministero.",
    pattern: /\b(dall'?\s?estero|spedizione internazionale|spediamo dall|made in (india|china|cina))\b/iu },
]

const order: Record<Level, number> = { alto: 3, medio: 2, basso: 1 }

export function checkAd(text: string): AdResult {
  const input = text.slice(0, 2000)
  const signals = rules.flatMap((rule) => {
    const m = input.match(rule.pattern)
    return m ? [{ id: rule.id, level: rule.level, title: rule.title, why: rule.why, match: m[0].trim() }] : []
  }).sort((a, b) => order[b.level] - order[a.level])
  const level = signals[0]?.level ?? "nessuno"
  return { level, signals }
}

export const levelLabel: Record<AdResult["level"], string> = {
  alto: "Segnali d’allarme importanti",
  medio: "Segnali che chiedono attenzione",
  basso: "Un segnale da verificare",
  nessuno: "Nessun segnale riconosciuto",
}
