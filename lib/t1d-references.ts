export const t1dReferences = {
  // Selezione di servizi documentati dalle aziende sanitarie e ospedaliere.
  centres: [
    {
      name: "Diabetologia pediatrica · Policlinico Federico II", city: "Napoli", region: "Campania",
      address: "Via Sergio Pansini, 5", label: "Bambini e adolescenti",
      source: { label: "AOU Federico II · Diabetologia pediatrica", href: "https://www.policlinico.unina.it/siti/diabetologiapediatrica_obesita/chisiamo.php" },
    },
    {
      name: "Diabetologia pediatrica · Ospedale Sant’Eugenio", city: "Roma", region: "Lazio",
      address: "Piazzale dell’Umanesimo, 10", label: "Bambini e adolescenti",
      source: { label: "ASL Roma 2 · Pediatria Sant’Eugenio", href: "https://aslroma2.it/index.php/uoc-pediatria-ospedale-s-eugenio-cto" },
    },
    {
      name: "Endocrinologia e diabetologia · Ospedale Bambino Gesù, sede San Paolo", city: "Roma", region: "Lazio",
      address: "Viale di San Paolo, 15", label: "Bambini e adolescenti",
      source: { label: "Ospedale Bambino Gesù · Ambulatori di diabetologia", href: "https://www.ospedalebambinogesu.it/diabetologia-e-patologia-dell-accrescimento-94769/" },
    },
    {
      name: "Diabetologia · Policlinico di Milano", city: "Milano", region: "Lombardia",
      address: "Via Francesco Sforza, 28", label: "Diabetologia clinica",
      source: { label: "Policlinico di Milano · Diabetologia", href: "https://www.policlinico.mi.it/reparti/172/diabetologia" },
    },
    {
      name: "Diabetologia pediatrica · Ospedale Vittore Buzzi", city: "Milano", region: "Lombardia",
      address: "Via Castelvetro, 32", label: "Bambini e adolescenti",
      source: { label: "ASST Fatebenefratelli Sacco · Diabetologia pediatrica", href: "https://www.asst-fbf-sacco.it/centri-specialistici/130/servizio-di-diabetologia-pediatrica" },
    },
    {
      name: "Endocrinologia e malattie metaboliche · Ospedale Oftalmico", city: "Torino", region: "Piemonte",
      address: "Via Juvarra, 19", label: "Diabetologia clinica",
      source: { label: "ASL Città di Torino · Endocrinologia e malattie metaboliche", href: "https://www.aslcittaditorino.it/strutture/endocrinologia-e-malattie-metaboliche-ospedale-oftalmico/" },
    },
    {
      name: "Ambulatorio di diabetologia pediatrica · Policlinico Sant’Orsola", city: "Bologna", region: "Emilia-Romagna",
      address: "Area Sant’Orsola, Padiglione 16", label: "Bambini, adolescenti e giovani adulti",
      source: { label: "Policlinico Sant’Orsola · Ambulatorio di diabetologia pediatrica", href: "https://www.aosp.bo.it/il-policlinico/strutture/pediatria/ambulatorio-di-diabetologia-pediatrica" },
    },
    {
      name: "Diabetologia pediatrica · Azienda Ospedale Università Padova", city: "Padova", region: "Veneto",
      label: "Bambini e adolescenti",
      source: { label: "Azienda Ospedale Università Padova · Diabete tipo 1", href: "https://www.aopd.veneto.it/Diabete-Tipo-1-diagnosi-precoce-e-supporto-multidisciplinare" },
    },
    {
      name: "Diabetologia pediatrica · Ospedale Giovanni XXIII", city: "Bari", region: "Puglia",
      label: "Bambini e adolescenti",
      source: { label: "Puglia Salute · Diabetologia pediatrica del Giovanni XXIII", href: "https://sist.sanita.puglia.it/de/web/ospedalegiovannixxiii/unita-operative-pediatrico_det/-/journal_content/56/36067/malattie-metaboliche-e-genetiche" },
    },
    {
      name: "Endocrinologia · Policlinico Paolo Giaccone", city: "Palermo", region: "Sicilia",
      address: "Via del Vespro, 129", label: "Diabetologia clinica",
      source: { label: "Policlinico di Palermo · Percorso per la gestione del diabete", href: "https://policlinico.pa.it/documents/d/guest/PDTA%20n13%20-%20GestionePazienteDiabetico#page=23" },
    },
    {
      name: "Diabetologia pediatrica · Ospedale Microcitemico Antonio Cao", city: "Cagliari", region: "Sardegna",
      address: "Via Edward Jenner", label: "Bambini e adolescenti",
      source: { label: "ASL Cagliari · Diabetologia pediatrica al Microcitemico", href: "https://www.asl8cagliari.it/bimbi-celiaci-e-diabetestudio-del-microcitemico-pubblicato-negli-usa/" },
    },
  ],
  // Iscrizioni incrociate con l’elenco RUNTS del 1° dicembre 2026. La mappa indica il comune.
  associations: [
    {
      id: "t1d-diabete-junior-campania", name: "Diabete Junior Campania APS", city: "Napoli", region: "Campania",
      label: "Sostegno a giovani e famiglie", areaOnly: true,
      source: { label: "AGD Italia · Rete delle associazioni affiliate", href: "https://www.agditalia.it/chi-siamo/associazioni-affiliate-2/" },
    },
    {
      id: "t1d-agd-bologna", name: "AGD Bologna ODV", city: "Bologna", region: "Emilia-Romagna",
      label: "Sostegno alle famiglie e attività educative", areaOnly: true,
      source: { label: "AGD Bologna · Attività e contatti", href: "https://agdbologna.com/associazione-giovani-diabetici/" },
    },
    {
      id: "t1d-agd-parma", name: "AGD Parma ODV", city: "Parma", region: "Emilia-Romagna",
      label: "Supporto e formazione sul diabete di tipo 1", areaOnly: true,
      source: { label: "AGD Parma · Attività e contatti", href: "https://www.agdparma.it/" },
    },
    {
      id: "t1d-agd-padova", name: "AGD Padova APS", city: "Padova", region: "Veneto",
      label: "Supporto alle famiglie e sensibilizzazione", areaOnly: true,
      source: { label: "AGD Padova · Chi siamo", href: "https://agdpadova.it/chi-siamo/" },
    },
    {
      id: "t1d-agd-verona", name: "AGD Verona ODV", city: "Verona", region: "Veneto",
      label: "Sostegno a bambini, ragazzi e famiglie", areaOnly: true,
      source: { label: "AGD Verona · Attività e contatti", href: "https://www.agdverona.it/" },
    },
    {
      id: "t1d-avd1", name: "Associazione Valdostana Diabetici Tipo 1 ODV", city: "Aosta", region: "Valle d’Aosta",
      label: "Informazione e sostegno a persone e famiglie", areaOnly: true,
      source: { label: "AVD1 · Obiettivi e contatti", href: "https://www.diabete1vda.it/chi-siamo/" },
    },
    {
      id: "t1d-agd-pisa", name: "AGD Pisa APS", city: "Pisa", region: "Toscana",
      label: "Formazione e sostegno alle famiglie", areaOnly: true,
      source: { label: "AGD Pisa · Chi siamo", href: "https://www.agdpisa.org/chi-siamo/" },
    },
    {
      id: "t1d-agd-capitanata", name: "AGD Capitanata APS", city: "San Giovanni Rotondo", region: "Puglia",
      label: "Rete territoriale per giovani con diabete", areaOnly: true,
      source: { label: "AGD Italia · Rete delle associazioni affiliate", href: "https://www.agditalia.it/chi-siamo/associazioni-affiliate-2/" },
    },
  ] as const,
}
