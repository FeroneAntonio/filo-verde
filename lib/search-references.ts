type Reference = { label: string; href: string }
type CentreReference = {
  name: string
  city: string
  region: string
  address?: string
  coordinates?: [number, number]
  coordinateSource?: Reference
  source: Reference
}
type Reimbursement = { inn: string; className: string; reference: string; source: Reference }
const friuli = {
  label: "Regione Friuli Venezia Giulia · Centri prescrittori, elenco 2024",
  href: "https://www.regione.fvg.it/rafvg/export/sites/default/RAFVG/salute-sociale/sistema-sociale-sanitario/FOGLIA117/allegati/26062024_Centri_per_la_prescrizione_di_Farmaci_sottoposti_a_monitoraggio_AIFA_Area_oncologica_e_onco-ematologica.pdf#page=9",
}
const slaDirectory = {
  label: "Ministero e ISS · Centri specialistici per la SLA",
  href: "https://www.malattierare.gov.it/centri_cura/elenco_per_malattia/144",
}
const slaCentreSource = (path: string): Reference => ({
  label: "Ministero e ISS · Scheda del centro",
  href: `https://www.malattierare.gov.it/centri_cura/${path}`,
})
const slaTofersen = {
  label: "AIFA · Registro di monitoraggio del tofersen",
  href: "https://www.aifa.gov.it/-/attivazione-web-e-pubblicazione-schede-di-monitoraggio-registro-qalsody",
}
const veneto = {
  label: "Regione Veneto · Centri prescrittori, registro e classificazione",
  href: "https://bur.regione.veneto.it/BurvServices/pubblica/DettaglioDecreto.aspx?id=428536",
}

export const scenarioReferences = {
  slaMolecules: [
    {
      inn: "riluzolo", className: "A/PHT per la confezione citata",
      reference: "La classificazione dipende dalla confezione. La determina citata identifica il regime e le condizioni applicabili.",
      source: { label: "Gazzetta Ufficiale · Determina AIFA 70/2024", href: "https://www.gazzettaufficiale.it/eli/gu/2024/02/17/40/sg/pdf#page=41" },
    },
    {
      inn: "tofersen", className: "Rimborsabilità con registro AIFA",
      reference: "Il rimborso riguarda gli adulti con SLA associata a mutazione SOD1, secondo la determina e il registro.",
      source: slaTofersen,
    },
  ] satisfies Reimbursement[],
  slaCentres: [
    {
      name: "Policlinico Umberto I", city: "Roma", region: "Lazio",
      address: "Viale del Policlinico, 155", source: slaCentreSource("per_malattia/598/144"),
      coordinates: [41.9065619, 12.5100419],
      coordinateSource: { label: "Wikidata · Coordinate del presidio", href: "https://www.wikidata.org/wiki/Q500377#P625" },
    },
    {
      name: "Ospedale San Camillo-Forlanini", city: "Roma", region: "Lazio",
      address: "Circonvallazione Gianicolense, 87", source: slaCentreSource("per_malattia/600/144"),
      coordinates: [41.8630761, 12.4538969],
      coordinateSource: { label: "Wikidata · Coordinate del presidio", href: "https://www.wikidata.org/wiki/Q30280830#P625" },
    },
    {
      name: "Ospedale Niguarda", city: "Milano", region: "Lombardia",
      address: "Piazza Ospedale Maggiore, 3", source: slaCentreSource("per_malattia/38/144"),
      coordinates: [45.5093281, 9.1884761],
      coordinateSource: { label: "Wikidata · Coordinate del presidio", href: "https://www.wikidata.org/wiki/Q3886620#P625" },
    },
    {
      name: "Istituto Neurologico Carlo Besta", city: "Milano", region: "Lombardia",
      address: "Via Celoria, 11", source: slaCentreSource("per_malattia/49/144"),
      coordinates: [45.4771861, 9.230385],
      coordinateSource: { label: "Wikidata · Coordinate del presidio", href: "https://www.wikidata.org/wiki/Q5041465#P625" },
    },
    {
      name: "Policlinico Federico II", city: "Napoli", region: "Campania",
      address: "Via Sergio Pansini, 5", source: slaCentreSource("dettaglio/863"),
    },
    {
      name: "Centro NeMO · Ospedale Monaldi", city: "Napoli", region: "Campania",
      address: "Via Leonardo Bianchi, Ospedale Monaldi, Blocco A Nord", source: slaCentreSource("per_malattia/864/144"),
    },
    {
      name: "Policlinico di Bari", city: "Bari", region: "Puglia",
      address: "Piazza Giulio Cesare, 11", source: slaCentreSource("per_malattia/222/144"),
      coordinates: [41.1116306, 16.8591],
      coordinateSource: { label: "Wikidata · Coordinate del presidio", href: "https://www.wikidata.org/wiki/Q3907282#P625" },
    },
    {
      name: "Ospedale Di Venere", city: "Bari", region: "Puglia",
      address: "Via Ospedale Di Venere, 1", source: slaCentreSource("per_malattia/705/144"),
    },
    {
      name: "Policlinico San Martino", city: "Genova", region: "Liguria",
      address: "Largo Rosanna Benzi, 10", source: slaCentreSource("dettaglio/93"),
    },
    {
      name: "AOU Careggi", city: "Firenze", region: "Toscana",
      address: "Viale Pieraccini, 17", source: slaCentreSource("per_malattia/147/144"),
    },
    {
      name: "Policlinico Paolo Giaccone", city: "Palermo", region: "Sicilia",
      address: "Via del Vespro, 129", source: slaCentreSource("dettaglio/299"),
    },
    {
      name: "Ospedale Brotzu", city: "Cagliari", region: "Sardegna",
      address: "Piazzale Alessandro Ricchi, 1", source: slaCentreSource("dettaglio/500"),
    },
  ] satisfies CentreReference[],
  slaDirectory,
  slaTofersen,
  migraineMolecules: [
    {
      inn: "erenumab", className: "A/PHT",
      reference: "Prescrizione nei centri regionali autorizzati con registro di monitoraggio AIFA per l’indicazione rimborsata.",
      source: veneto,
    },
    {
      inn: "galcanezumab", className: "A/PHT",
      reference: "Prescrizione nei centri regionali autorizzati con registro di monitoraggio AIFA per l’indicazione rimborsata.",
      source: { label: "Gazzetta Ufficiale · Classificazione e prescrizione", href: "https://www.gazzettaufficiale.it/eli/gu/2023/03/23/70/sg/pdf#page=83" },
    },
    {
      inn: "rimegepant", className: "A/PHT",
      reference: "Il monitoraggio distingue il piano terapeutico per l’episodio acuto e il registro per la prevenzione dell’emicrania episodica, secondo i criteri AIFA.",
      source: { label: "AIFA · Determina 787/2025", href: "https://www.aifa.gov.it/documents/20142/961234/Determina_Pres-787-2025_VYDURA.pdf#page=4" },
    },
  ] satisfies Reimbursement[],
  migraineCentres: [
    {
      name: "Centro cefalee · Policlinico Umberto I", city: "Roma", region: "Lazio",
      source: { label: "Policlinico Umberto I · Centro cefalee", href: "https://www.policlinicoumberto1.it/ambulatorio/centro-cefalee/" },
    },
    {
      name: "Centro cefalee · Ospedale Niguarda", city: "Milano", region: "Lombardia",
      source: { label: "ASST Niguarda · Neurologia", href: "https://www.ospedaleniguarda.it/strutture/info/neurologia" },
    },
    {
      name: "Ambulatorio cefalee · Policlinico Federico II", city: "Napoli", region: "Campania",
      source: { label: "AOU Federico II · Prestazioni ambulatoriali SSN", href: "https://www.policlinico.unina.it/archivio_documenti/listeAttesa/2024/IVtrim/Tempi%20medi%20di%20attesa%20prestazioni%20ambulatoriali.pdf#page=4" },
    },
  ] satisfies CentreReference[],
  migrainePrescribers: [
    veneto,
    { label: "Regione Veneto · Centri prescrittori e piano di monitoraggio", href: "https://bur.regione.veneto.it/BurvServices/Pubblica/DettaglioDecreto.aspx?id=565262" },
  ] satisfies Reference[],
  oncologyCentres: [
    {
      name: "Ematologia · Policlinico Umberto I", city: "Roma", region: "Lazio",
      source: { label: "Policlinico Umberto I · Ematologia", href: "https://www.policlinicoumberto1.it/unita/ematologia/" },
    },
    {
      name: "Ematologia · Ospedale Niguarda", city: "Milano", region: "Lombardia",
      source: { label: "ASST Niguarda · Ematologia", href: "https://www.ospedaleniguarda.it/strutture/info/ematologia" },
    },
    {
      name: "Ematologia · Policlinico Federico II", city: "Napoli", region: "Campania",
      source: { label: "AOU Federico II · Dipartimenti e strutture assistenziali", href: "https://www.policlinico.unina.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/134/UT/systemPrint" },
    },
    { name: "Clinica ematologica · Ospedale Santa Maria della Misericordia", city: "Udine", region: "Friuli Venezia Giulia", source: friuli },
    { name: "Ematologia clinica · Ospedale di Cattinara", city: "Trieste", region: "Friuli Venezia Giulia", source: friuli },
    { name: "Dipartimento di oncologia medica · Centro di Riferimento Oncologico", city: "Aviano", region: "Friuli Venezia Giulia", source: friuli },
    { name: "Ospedale Santa Maria degli Angeli", city: "Pordenone", region: "Friuli Venezia Giulia", source: friuli },
  ] satisfies CentreReference[],
  huntingtonCentres: [
    {
      name: "Neurologia · Azienda ospedaliero-universitaria Federico II", city: "Napoli", region: "Campania",
      source: { label: "Ministero e ISS · Percorso per la malattia di Huntington", href: "https://www.malattierare.gov.it/centri_cura/per_malattia/863/150" },
    },
    {
      name: "Azienda ospedaliero-universitaria Sant’Andrea", city: "Roma", region: "Lazio",
      source: { label: "Ministero e ISS · Centri di diagnosi e cura", href: "https://www.malattierare.gov.it/centri_cura/elenco_per_malattia/150" },
    },
    {
      name: "Policlinico di Bari", city: "Bari", region: "Puglia",
      source: { label: "Ministero e ISS · Centri di diagnosi e cura", href: "https://www.malattierare.gov.it/centri_cura/elenco_per_malattia/150" },
    },
    {
      name: "Percorso malattia di Huntington · Istituto Neurologico Carlo Besta", city: "Milano", region: "Lombardia",
      source: { label: "Istituto Neurologico Carlo Besta · Percorso clinico SSN", href: "https://www.istituto-besta.it/patologie/malattia-di-huntington-hd-10" },
    },
  ] satisfies CentreReference[],
  europeanAuthorisation: { label: "EMA · Autorizzazione europea", href: "https://www.ema.europa.eu/en/medicines/human/EPAR/adcetris" },
  tominersenDevelopment: {
    label: "EMA · Piano di sviluppo pediatrico di tominersen",
    href: "https://www.ema.europa.eu/en/medicines/human/paediatric-investigation-plans/emea-002546-pip01-19",
  },
  italianStatus: { label: "AIFA · Determina di rimborsabilità in Italia", href: "https://www.aifa.gov.it/documents/20142/847786/Determina_ADCETRIS_GU.pdf" },
  huntingtonDirectory: { label: "Ministero e ISS · Elenco dei centri italiani per la malattia di Huntington", href: "https://www.malattierare.gov.it/centri_cura/elenco_per_malattia/150" },
  huntingtonNetwork: { label: "ERN-RND · Rete europea per le malattie neurologiche rare", href: "https://www.ern-rnd.eu/" },
}
