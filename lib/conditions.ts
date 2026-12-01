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
  Campania: ["Naples", "Napoli", "Salerno", "Avellino", "Caserta", "Benevento", "Telese Terme"],
  "Emilia-Romagna": ["Bologna", "Modena", "Parma", "Reggio Emilia", "Ferrara", "Rimini", "Cesena", "Forlì", "Meldola", "Piacenza", "Ravenna"],
  "Friuli-Venezia Giulia": ["Trieste", "Udine", "Pordenone", "Aviano"],
  Lazio: ["Rome", "Roma", "Latina", "Frosinone", "Viterbo"],
  Liguria: ["Genoa", "Genova", "La Spezia", "Savona"],
  Lombardia: ["Milan", "Milano", "Bergamo", "Brescia", "Pavia", "Monza", "Varese", "Rozzano", "Segrate", "Cremona", "Lecco", "Como", "Mantova", "San Donato Milanese", "Sesto San Giovanni", "Lodi", "Castellanza", "Tradate"],
  Marche: ["Ancona", "Torrette", "Pesaro", "Macerata"],
  Molise: ["Campobasso", "Isernia", "Pozzilli"],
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
  const normalize = (value: string) => value.trim().toLocaleLowerCase("it").normalize("NFC").replace(/[’‘]/gu, "'")
  const normalized = normalize(city)
  return regionCities[region].some((name) => normalize(name) === normalized)
}
