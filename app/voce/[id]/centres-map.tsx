"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, MapPin } from "lucide-react"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import outline from "./italy-outline.json"
import styles from "./centres-map.module.css"

export type MapCentre = {
  id: string
  name: string
  city: string
  region?: string
  label?: string
  href?: string
  source?: { label: string; href: string }
}

type CentresMapProps = {
  heading: string
  centres: readonly MapCentre[]
  origin?: [number, number]
  city?: string
  note?: string
  id: string
}

type Point = { x: number; y: number }
type MapRow = MapCentre & { point?: Point; km?: number }
type Marker = Point & { rows: MapRow[] }

function project([lat, lon]: [number, number]): Point {
  return {
    x: (lon - outline.west) / (outline.east - outline.west) * outline.width,
    y: (outline.north - lat) / (outline.north - outline.south) * outline.height,
  }
}

function markersFor(rows: MapRow[], stageWidth: number) {
  // Raggruppa i punti più vicini della superficie tattile, anche a schermi stretti.
  const separation = 50 * outline.width / stageWidth
  const markers: Marker[] = []
  for (const row of rows) {
    if (!row.point) continue
    const { x, y } = row.point
    const nearby = markers.find((marker) => Math.hypot(marker.x - x, marker.y - y) < separation)
    if (nearby) nearby.rows.push(row)
    else markers.push({ x, y, rows: [row] })
  }
  return markers
}

function mapsHref(centre: MapCentre) {
  const name = centre.name.trim()
  const municipality = centre.city.trim()
  const query = [name, ...(municipality && name.toLocaleLowerCase("it") !== municipality.toLocaleLowerCase("it") ? [municipality] : []), "Italia"]
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.join(", "))}`
}

export default function CentresMap({ heading, centres, origin, city, note, id }: CentresMapProps) {
  const stage = useRef<HTMLDivElement>(null)
  const [stageWidth, setStageWidth] = useState(320)
  const [selectedId, setSelectedId] = useState<string>()
  const rows = centres.map((centre) => {
    const coordinates = cityCoordinates(centre.city)
    return {
      ...centre,
      point: coordinates ? project(coordinates) : undefined,
      km: origin && coordinates ? distanceKm(origin, coordinates) : undefined,
    }
  }).sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity)
    || a.city.localeCompare(b.city, "it") || a.name.localeCompare(b.name, "it"))
  const markers = markersFor(rows, stageWidth)
  const rowId = (centreId: string) => `${id}-centro-${encodeURIComponent(centreId)}`
  const selectedMarker = markers.find((marker) => marker.rows.some((row) => row.id === selectedId))
  const selectedRows = new Set(selectedMarker?.rows.map((row) => row.id))

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const measure = () => {
      if (element.clientWidth) setStageWidth(element.clientWidth)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [centres.length])

  function showMarker(marker: Marker) {
    if (marker === selectedMarker) {
      setSelectedId(undefined)
      return
    }
    const first = marker.rows[0]
    setSelectedId(first.id)
    const row = document.getElementById(rowId(first.id))
    row?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: "nearest", behavior: "instant" })
  }

  return (
    <section className={styles.section} aria-labelledby={`${id}-titolo`}>
      <h3 id={`${id}-titolo`}><MapPin size={21} aria-hidden="true" />{heading}</h3>
      {note && <p className="fine">{note}</p>}
      {origin && (
        <p className="fine">
          Distanze indicative in linea d’aria{city ? ` dal centro di ${city}` : " tra i centri dei comuni"}.
        </p>
      )}
      {rows.length ? (
        <div className={styles.layout}>
          <figure className={styles.figure} aria-label="Mappa dell’Italia">
            <div className={styles.stage} ref={stage} style={{ aspectRatio: `${outline.width} / ${outline.height}` }}>
              <svg viewBox={`0 0 ${outline.width} ${outline.height}`} aria-hidden="true" focusable="false">
                <path d={outline.path} fillRule="evenodd" vectorEffect="non-scaling-stroke" />
              </svg>
              {markers.map((marker) => {
                const [first] = marker.rows
                const count = marker.rows.length
                const cities = [...new Set(marker.rows.map((row) => row.city))].join(", ")
                const label = count === 1 ? `Mostra ${first.name} a ${first.city} nell’elenco` : `Mostra ${count} centri nell’elenco · ${cities}`
                return (
                  <button
                    key={first.id}
                    className={styles.marker}
                    type="button"
                    style={{ left: `${marker.x / outline.width * 100}%`, top: `${marker.y / outline.height * 100}%` }}
                    aria-label={label}
                    aria-controls={`${id}-elenco`}
                    aria-pressed={marker === selectedMarker}
                    onClick={() => showMarker(marker)}
                  >
                    <span aria-hidden="true">{count > 1 ? count : <MapPin size={17} />}</span>
                  </button>
                )
              })}
            </div>
            <figcaption className="fine">
              {markers.length ? "Seleziona un indicatore per trovare il centro nell’elenco. " : "Coordinate dei centri non disponibili. "}
              <a href={outline.source} target="_blank" rel="noopener noreferrer">{outline.label}</a>
              {" · "}<a href={outline.license} target="_blank" rel="noopener noreferrer">Pubblico dominio</a>
            </figcaption>
          </figure>
          <ul id={`${id}-elenco`} className={styles.centres} aria-label="Elenco dei centri">
            {rows.map((centre) => (
              <li
                key={centre.id}
                id={rowId(centre.id)}
                className={styles.centre}
                tabIndex={-1}
                data-active={selectedRows.has(centre.id) || undefined}
              >
                <strong>{centre.name}</strong>
                <span className="fine">
                  {[centre.city, centre.region, centre.label, centre.km !== undefined ? `circa ${centre.km} km` : undefined].filter(Boolean).join(" · ")}
                </span>
                <div className={styles.links}>
                  <a
                    className="link"
                    aria-label={`Apri ${centre.name} su Google Maps`}
                    href={mapsHref(centre)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >Apri in Maps <ArrowUpRight size={16} aria-hidden="true" /></a>
                  {centre.href?.startsWith("#") && <a className="link" href={centre.href}>Studi della scheda</a>}
                  {centre.href?.startsWith("/") && !centre.href.startsWith("//") && (
                    <Link className="link" href={centre.href} prefetch={false}>Scheda del centro</Link>
                  )}
                </div>
                {centre.source && (
                  <a className="link" href={centre.source.href} target="_blank" rel="noopener noreferrer">
                    {centre.source.label} <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : <p>Nessun centro da mostrare per questa ricerca.</p>}
    </section>
  )
}
