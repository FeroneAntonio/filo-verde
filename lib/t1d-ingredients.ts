import { sourceInfo } from "./catalog-types.ts"
import type { IngredientProgress } from "./molecule-progress.ts"
import type { Centre } from "./trials.ts"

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

const stageThreeSites: Centre[] = [
  ["Bologna", "IRCCS Azienda Ospedaliero-Universitaria di Bologna Policlinico di Sant’Orsola · Pediatria"],
  ["Firenze", "Azienda Ospedaliera Universitaria Meyer IRCCS"],
  ["Genova", "IRCCS Istituto Giannina Gaslini"],
  ["Messina", "Policlinico Universitario di Messina"],
  ["Milano", "Sede senza denominazione pubblicata (1 di 2)"],
  ["Milano", "Sede senza denominazione pubblicata (2 di 2)"],
  ["Novara", "AOU Maggiore della Carità"],
  ["Pescara", "Ospedale Santo Spirito · Pediatria"],
  ["Roma", "AOU Policlinico Umberto I · Diabetologia"],
  ["Roma", "Ospedale Pediatrico Bambino Gesù"],
  ["Siena", "Università degli Studi di Siena · Dipartimento di Scienze Mediche, Chirurgiche e Neuroscienze"],
  ["Torino", "Ospedale Infantile Regina Margherita · AOU Città della Salute e della Scienza"],
  ["Verona", "Azienda Ospedaliera Universitaria Integrata di Verona"],
].map(([city, facility]) => ({ city, facility, country: "Italia", recruiting: true, status: "RECRUITING" }))

export const teplizumabProgress = {
  inn: "teplizumab",
  status: "EMA_APPROVED_PENDING_IT",
  indication: "Ritardo della progressione dallo stadio 2 allo stadio 3 · adulti e bambini da 8 anni",
  className: "C(nn) · confezione documentata",
  regulatoryNote: "La determina citata classifica la confezione in C(nn). La valutazione europea per lo stadio 2 si basa su uno studio di fase 2. Il rimborso aggiornato va verificato presso AIFA.",
  emaDate: "2026-01-08",
  aifaDate: "2026-11-04",
  completedClinicalPhases: [2],
  source: teplizumabAifa,
  professional: {
    aifa: teplizumabAifa,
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
  {
    inn: "teplizumab",
    status: "CLINICAL_TRIAL_ONLY",
    indication: "Diabete di tipo 1 in stadio 3 · esordio recente",
    regulatoryNote: "Il trial riguarda lo stadio 3 di recente esordio. L’indicazione autorizzata nell’UE riguarda il ritardo della progressione dallo stadio 2 allo stadio 3.",
    source: { label: "ClinicalTrials.gov · NCT07088068", href: "https://clinicaltrials.gov/study/NCT07088068" },
    // Sedi italiane e stato verificati nel registro il 1° dicembre 2026.
    trials: [{
      id: "NCT07088068",
      phases: ["PHASE3"],
      type: "INTERVENTIONAL",
      start: "2025-08-06",
      startType: "ACTUAL",
      primaryCompletion: { date: "2028-06-06", type: "ESTIMATED" },
      overallStatus: "RECRUITING",
      centres: stageThreeSites,
    }],
  },
]
