/** Patologie della demo, con il termine di ricerca inglese usato dal registro ClinicalTrials.gov. */
export type Condition = { id: string; name: string; short: string; query: string; area: "polmoni" | "nervi" | "metabolismo"; plain: string }

export const conditions: Condition[] = [
  { id: "diabete-1", name: "Diabete di tipo 1", short: "Diabete tipo 1", query: "type 1 diabetes", area: "metabolismo",
    plain: "Il corpo non produce più insulina. Si cura ogni giorno, con insulina e dispositivi che vanno rinnovati." },
  { id: "sla", name: "Sclerosi laterale amiotrofica", short: "SLA", query: "amyotrophic lateral sclerosis", area: "nervi",
    plain: "Una malattia che colpisce i nervi che muovono i muscoli. La ricerca è molto attiva." },
  { id: "sclerosi-multipla", name: "Sclerosi multipla", short: "Sclerosi multipla", query: "multiple sclerosis", area: "nervi",
    plain: "Il sistema immunitario attacca il rivestimento dei nervi. Esistono molte terapie e molti studi." },
  { id: "fibrosi-polmonare", name: "Fibrosi polmonare idiopatica", short: "Fibrosi polmonare", query: "idiopathic pulmonary fibrosis", area: "polmoni",
    plain: "Il tessuto dei polmoni si irrigidisce e respirare diventa più faticoso." },
  { id: "fibrosi-cistica", name: "Fibrosi cistica", short: "Fibrosi cistica", query: "cystic fibrosis", area: "polmoni",
    plain: "Una malattia genetica che riguarda soprattutto polmoni e digestione." },
  { id: "huntington", name: "Malattia di Huntington", short: "Huntington", query: "Huntington disease", area: "nervi",
    plain: "Una malattia genetica del sistema nervoso. Gli studi sono pochi e spesso all’estero." },
]

export const conditionById = (id: string) => conditions.find((c) => c.id === id)

export const regions = [
  "Abruzzo", "Basilicata", "Calabria", "Campania", "Emilia-Romagna", "Friuli-Venezia Giulia", "Lazio", "Liguria", "Lombardia", "Marche",
  "Molise", "Piemonte", "Puglia", "Sardegna", "Sicilia", "Toscana", "Trentino-Alto Adige", "Umbria", "Valle d’Aosta", "Veneto",
] as const
export type Region = (typeof regions)[number]

/** Principali città sede di centri clinici, per riconoscere i centri vicini senza geolocalizzare la persona. */
export const regionCities: Record<Region, string[]> = {
  Abruzzo: ["L'Aquila", "Pescara", "Chieti", "Teramo"],
  Basilicata: ["Potenza", "Matera"],
  Calabria: ["Catanzaro", "Cosenza", "Reggio Calabria", "Germaneto"],
  Campania: ["Naples", "Napoli", "Salerno", "Avellino", "Caserta", "Benevento", "Pozzilli", "Telese Terme"],
  "Emilia-Romagna": ["Bologna", "Modena", "Parma", "Reggio Emilia", "Ferrara", "Rimini", "Cesena", "Forlì", "Meldola", "Piacenza", "Ravenna"],
  "Friuli-Venezia Giulia": ["Trieste", "Udine", "Pordenone", "Aviano"],
  Lazio: ["Rome", "Roma", "Latina", "Frosinone", "Viterbo"],
  Liguria: ["Genoa", "Genova", "La Spezia", "Savona"],
  Lombardia: ["Milan", "Milano", "Bergamo", "Brescia", "Pavia", "Monza", "Varese", "Rozzano", "Segrate", "Cremona", "Lecco", "Como", "Mantova", "San Donato Milanese", "Sesto San Giovanni", "Lodi", "Castellanza", "Tradate"],
  Marche: ["Ancona", "Torrette", "Pesaro", "Macerata"],
  Molise: ["Campobasso", "Isernia"],
  Piemonte: ["Turin", "Torino", "Novara", "Orbassano", "Candiolo", "Cuneo", "Alessandria", "Veruno"],
  Puglia: ["Bari", "Foggia", "Lecce", "Taranto", "Brindisi", "San Giovanni Rotondo", "Acquaviva delle Fonti", "Tricase"],
  Sardegna: ["Cagliari", "Sassari", "Monserrato", "Nuoro"],
  Sicilia: ["Palermo", "Catania", "Messina", "Siracusa", "Troina", "Cefalù"],
  Toscana: ["Florence", "Firenze", "Pisa", "Siena", "Arezzo", "Livorno", "Lucca", "Prato"],
  "Trentino-Alto Adige": ["Trento", "Bolzano", "Rovereto"],
  Umbria: ["Perugia", "Terni"],
  "Valle d’Aosta": ["Aosta"],
  Veneto: ["Padua", "Padova", "Verona", "Venice", "Venezia", "Vicenza", "Treviso", "Negrar", "Rovigo", "Mestre", "Castelfranco Veneto"],
}

export function cityInRegion(city: string, region: Region) {
  const c = city.toLocaleLowerCase("it")
  return regionCities[region].some((name) => c.includes(name.toLocaleLowerCase("it")))
}
