import { sourceInfo } from "./catalog-types.ts"
import type { IngredientProgress } from "./molecule-progress.ts"

const aspartAifa = {
  label: "Gazzetta Ufficiale · Determina AIFA 195/2022",
  href: "https://www.gazzettaufficiale.it/eli/id/2022/03/18/22A01694/SG",
}
const glargineAifa = {
  label: "Gazzetta Ufficiale · Determina AIFA DG/1143/2020",
  href: "https://www.gazzettaufficiale.it/eli/id/2020/11/17/20A06187/SG",
}
const teplizumabAifa = {
  label: sourceInfo["aifa-teplizumab"].label,
  href: sourceInfo["aifa-teplizumab"].url,
}

export const teplizumabProgress = {
  inn: "teplizumab",
  status: "EMA_APPROVED_PENDING_IT",
  indication: "Ritardo della progressione dallo stadio 2 allo stadio 3 · adulti e bambini da 8 anni",
  className: "C(nn) · confezione documentata",
  regulatoryNote: "La determina citata classifica la confezione in C(nn). La valutazione europea per lo stadio 2 si basa su uno studio di fase 2. Il rimborso aggiornato va verificato presso AIFA.",
  emaDate: "2026-01-08",
  aifaDate: "2026-11-04",
  timelineNote: "Le prime tre tappe documentano lo sviluppo della molecola. L’autorizzazione per lo stadio 2 si basa sullo studio di fase 2 TN-10. Lo studio di fase 3 PROTECT riguarda lo stadio 3 di recente esordio.",
  stageEvidence: {
    phase1: {
      text: "Il dossier descrive lo studio PRV-031-004 di fase 1, condotto su volontari sani per confrontare due versioni di teplizumab.",
      href: "https://www.ema.europa.eu/en/documents/assessment-report/teizeild-epar-public-assessment-report_en.pdf#page=161",
      source: "EMA · Dossier di valutazione, studi clinici",
    },
    phase2: {
      text: "TN-10 è lo studio di fase 2 su cui si basa l’autorizzazione europea per ritardare la progressione dallo stadio 2 allo stadio 3.",
      href: "https://www.ema.europa.eu/en/documents/assessment-report/teizeild-epar-public-assessment-report_en.pdf#page=215",
      source: "EMA · Studio TN-10",
    },
    phase3: {
      text: "Lo studio di fase 3 PROTECT si è concluso nel 2023. Riguardava bambini e adolescenti con diabete di tipo 1 in stadio 3 di recente esordio.",
      href: "https://clinicaltrials.gov/study/NCT03875729",
      source: "ClinicalTrials.gov · NCT03875729",
    },
    aifa: {
      text: "La determina italiana del 4 novembre 2026 documenta la classe C(nn) per la confezione citata. Lo stato aggiornato del rimborso SSN va verificato presso AIFA.",
      href: teplizumabAifa.href,
      source: teplizumabAifa.label,
    },
  },
  source: teplizumabAifa,
  professional: {
    aifa: teplizumabAifa,
    supply: "RNRL · prescrizione di un centro ospedaliero o di endocrinologo, internista o pediatra, da rinnovare volta per volta.",
    ema: { label: "EMA · Valutazione per il diabete di tipo 1 in stadio 2", href: "https://www.ema.europa.eu/en/documents/assessment-report/teizeild-epar-public-assessment-report_en.pdf#page=215" },
  },
  // Studio TN-10 valutato dall’EMA, concluso e senza sedi italiane nel registro.
  trials: [{
    id: "NCT01030861",
    phases: ["PHASE2"],
    type: "INTERVENTIONAL",
    start: "2010-08",
    startType: "ACTUAL",
    primaryCompletion: { date: "2018-11", type: "ACTUAL" },
    overallStatus: "COMPLETED",
    centres: [],
  }],
} satisfies IngredientProgress

export const t1dIngredients: readonly IngredientProgress[] = [
  {
    inn: "insulina aspart",
    status: "SSN_AVAILABLE",
    indication: "Terapia insulinica sostitutiva · insulina ad azione rapida",
    className: "A · confezioni documentate",
    regulatoryNote: "La determina documenta il trattamento del diabete mellito da 1 anno di età per le confezioni indicate. Le confezioni AIC 048857027 e 048857041 figurano anche nell’elenco AIFA di classe A del 31 luglio 2026.",
    emaDate: "2020-06-25",
    aifaDate: "2022-03-08",
    source: aspartAifa,
    professional: {
      aifa: aspartAifa,
      ema: { label: "EMA · Scheda dell’insulina aspart", href: "https://www.ema.europa.eu/en/medicines/human/EPAR/insulin-aspart-sanofi" },
      supply: "Prescrizione medica ripetibile (RR) per le confezioni della determina.",
    },
  },
  {
    inn: "insulina glargine",
    status: "SSN_AVAILABLE",
    indication: "Terapia insulinica sostitutiva · insulina basale a lunga durata d’azione",
    className: "A · confezione documentata",
    regulatoryNote: "La determina documenta il trattamento del diabete mellito da 6 anni di età per le confezioni indicate. La confezione AIC 043192347 figura anche nell’elenco AIFA di classe A del 31 luglio 2026.",
    aifaDate: "2020-11-05",
    source: glargineAifa,
    professional: {
      aifa: glargineAifa,
      ema: { label: "EMA · Scheda dell’insulina glargine", href: "https://www.ema.europa.eu/en/medicines/human/EPAR/toujeo" },
    },
  },
  teplizumabProgress,
]
