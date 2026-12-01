/**
 * Coordinate indicative dei principali capoluoghi e città sede di centri, per una distanza in linea d'aria.
 * Calcolo solo nel browser: il domicilio non lascia il dispositivo.
 */
const cities: Record<string, [number, number]> = {
  roma: [41.9028, 12.4964], milano: [45.4642, 9.19], napoli: [40.8518, 14.2681], torino: [45.0703, 7.6869],
  palermo: [38.1157, 13.3615], genova: [44.4056, 8.9463], bologna: [44.4949, 11.3426], firenze: [43.7696, 11.2558],
  bari: [41.1171, 16.8719], catania: [37.5079, 15.083], venezia: [45.4408, 12.3155], verona: [45.4384, 10.9916],
  messina: [38.1938, 15.554], padova: [45.4064, 11.8768], trieste: [45.6495, 13.7768], brescia: [45.5416, 10.2118],
  parma: [44.8015, 10.3279], modena: [44.6471, 10.9252], "reggio emilia": [44.6989, 10.6297], perugia: [43.1107, 12.3908],
  cagliari: [39.2238, 9.1217], pisa: [43.7228, 10.4017], siena: [43.3188, 11.3308], ancona: [43.6158, 13.5189],
  pescara: [42.4618, 14.2161], "l'aquila": [42.3498, 13.3995], chieti: [42.3512, 14.1677], salerno: [40.6824, 14.7681],
  caserta: [41.0742, 14.3328], avellino: [40.9146, 14.7906], benevento: [41.1298, 14.7826], foggia: [41.4622, 15.5446],
  lecce: [40.3515, 18.175], taranto: [40.4644, 17.247], potenza: [40.6404, 15.8056], catanzaro: [38.9098, 16.5877],
  cosenza: [39.2983, 16.2537], "reggio calabria": [38.1113, 15.6473], sassari: [40.7259, 8.5557], trento: [46.0748, 11.1217],
  bolzano: [46.4983, 11.3548], udine: [46.0711, 13.2346], pavia: [45.1847, 9.1582], bergamo: [45.6983, 9.6773],
  monza: [45.5845, 9.2744], varese: [45.8206, 8.8251], novara: [45.4469, 8.6219], aosta: [45.7369, 7.3201],
  rozzano: [45.3811, 9.1547], negrar: [45.5289, 10.9389], pozzilli: [41.5115, 14.0629], campobasso: [41.5603, 14.6627],
  "san giovanni rotondo": [41.7064, 15.7286], ferrara: [44.8381, 11.6198], rimini: [44.0678, 12.5695], meldola: [44.1273, 12.0622],
  candiolo: [44.9597, 7.6028], orbassano: [45.0063, 7.5383], aviano: [46.0708, 12.5952], vicenza: [45.5455, 11.5354],
  pordenone: [45.9564, 12.6615], matera: [40.6684, 16.5936], terracina: [41.2873, 13.236], vigodarzere: [45.46, 11.88],
  treviso: [45.6669, 12.243], livorno: [43.5485, 10.3106], terni: [42.5636, 12.6427], latina: [41.4676, 12.9037],
}
const english: Record<string, string> = { rome: "roma", milan: "milano", naples: "napoli", turin: "torino", florence: "firenze", genoa: "genova", padua: "padova", venice: "venezia", syracuse: "siracusa", leghorn: "livorno" }

export function cityCoordinates(name: string): [number, number] | undefined {
  const key = name.toLocaleLowerCase("it").replace(/\s*\(.*\)$/u, "").trim()
  return cities[english[key] ?? key]
}

/** Distanza in linea d'aria (formula dell'emisenoverso), in km. */
function distanceInKm(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLng = (b[1] - a[1]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)))
}


export function distanceKm(a: [number, number], b: [number, number]) {
  return Math.round(distanceInKm(a, b))
}

/** Ordina una lista senza modificare i dati di origine. Le sedi senza coordinate seguono quelle localizzabili. */
export function rankByDistance<T>(items: readonly T[], origin: [number, number] | undefined, coordinates: (item: T) => [number, number] | undefined) {
  return items.map((item) => {
    const point = origin && coordinates(item)
    return { item, km: origin && point ? distanceInKm(origin, point) : undefined }
  }).sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity))
    .map(({ item, km }) => ({ item, km: km === undefined ? undefined : Math.round(km) }))
}
