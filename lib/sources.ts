import { europeanRegistryUrl, italianRegistryUrl } from "./site-check"

/** Fonti istituzionali e registri pubblici usati da Filo Verde. Data di consultazione mostrata accanto a ogni rimando. */
export const consulted = "1° dicembre 2026"

export const sources = {
  ctgov: { name: "ClinicalTrials.gov · registro pubblico degli studi", href: "https://clinicaltrials.gov/" },
  ctis: { name: "EMA · Mappa degli studi clinici (CTIS)", href: "https://trialmap.ema.europa.eu/?language=en" },
  ricerca: { name: "La ricerca siamo noi · Accademia dei Pazienti", href: "https://laricercasiamonoi.accademiadeipazienti.org/" },
  ema: { name: "EMA · Come si autorizza un medicinale", href: "https://www.ema.europa.eu/en/about-us/what-we-do/authorisation-medicines" },
  aifa: { name: "AIFA · Liste dei farmaci", href: "https://www.aifa.gov.it/liste-dei-farmaci" },
  efpia: { name: "EFPIA · Patients W.A.I.T. Indicator 2025", href: "https://www.efpia.eu/media/mnfdwzax/efpia-patients-wait-indicator-2025.pdf#page=18" },
  early: { name: "AIFA · Accesso precoce", href: "https://www.aifa.gov.it/accesso-precoce-uso-off-label" },
  law648: { name: "AIFA · Legge 648/1996", href: "https://www.aifa.gov.it/legge-648-96" },
  compassionate: { name: "AIFA · Uso compassionevole", href: "https://www.aifa.gov.it/farmaci-a-uso-compassionevole" },
  fund: { name: "AIFA · Fondo nazionale", href: "https://www.aifa.gov.it/fondo-nazionale-aifa" },
  ministry: { name: "Ministero della Salute · Elenco dei venditori online autorizzati", href: italianRegistryUrl },
  emaRetailers: { name: "EMA · Registri nazionali dei venditori online di medicinali", href: europeanRegistryUrl },
  falsifiedMedicinesDirective: { name: "EUR-Lex · Direttiva 2011/62/UE", href: "https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32011L0062" },
  logo: { name: "Ministero della Salute · Logo comune", href: "https://www.salute.gov.it/new/it/tema/farmacie/logo-comune-e-sito-web-la-vendita-line/" },
  sop: { name: "Ministero della Salute · Vendita online dei medicinali SOP", href: "https://www.salute.gov.it/new/it/tema/farmacie/autorizzazione-alla-vendita-line/" },
  integratori: { name: "Ministero della Salute · Uso consapevole degli integratori alimentari", href: "https://www.salute.gov.it/portale/documentazione/p6_2_5_1.jsp?id=191&lingua=italiano" },
  registroIntegratori: { name: "Ministero della Salute · Registro degli integratori alimentari", href: "https://www.salute.gov.it/new/it/tema/alimenti-fini-medici-speciali-ed-integratori/registro-degli-integratori-alimentari/" },
  dlgs17: { name: "Gazzetta Ufficiale · D.Lgs. 17/2014", href: "https://www.gazzettaufficiale.it/eli/id/2014/03/07/14G00027/sg" },
  crime: { name: "AIFA · Contrasto al crimine farmaceutico", href: "https://www.aifa.gov.it/it/web/guest/contrasto-al-crimine-farmaceutico" },
  reportOnlineMedicines: { name: "AIFA · Segnalazioni sulla vendita online di medicinali", href: "https://www.aifa.gov.it/contrasto-al-crimine-farmaceutico" },
  fakes: { name: "AIFA · Sei annunci illeciti su dieci non vengono riconosciuti", href: "https://www.aifa.gov.it/-/farmaci-contraffatti-sei-annunci-online-illeciti-su-dieci-non-vengono-riconosciuti" },
  team: { name: "Ministero della Salute · Assistenza sanitaria nei paesi UE", href: "https://www.salute.gov.it/new/it/tema/assistenza-sanitaria-internazionale/" },
  gdpr: { name: "EUR-Lex · Regolamento (UE) 2016/679", href: "https://eur-lex.europa.eu/eli/reg/2016/679/oj" },
} as const

export type SourceId = keyof typeof sources
