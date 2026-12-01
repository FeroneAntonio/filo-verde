"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import Link from "next/link"
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Minus, Plus, Search } from "lucide-react"
import { normalizeCatalog } from "@/lib/catalog-types"
import { cityCoordinates, distanceKm } from "@/lib/geo"
import GoogleCentresMap, { type GoogleViewport } from "./google-centres-map"
import styles from "./centres-map.module.css"

export type MapCentre = {
  id: string
  name: string
  city: string
  region?: string
  label?: string
  href?: string
  address?: string
  areaOnly?: boolean
  coordinates?: [number, number]
  coordinateSource?: { label: string; href: string }
  source?: { label: string; href: string }
}

type CentresMapProps = {
  heading: string
  centres: readonly MapCentre[]
  origin?: [number, number]
  city?: string
  note?: ReactNode
  controls?: ReactNode
  priorityRegions?: readonly string[]
  id: string
}

type Point = { x: number; y: number }
type MapRow = MapCentre & { position?: [number, number]; point?: Point; km?: number }
type Marker = Point & { rows: MapRow[] }
type Camera = Point & { zoom: number }
type Drag = { pointerId: number; x: number; y: number; camera: Camera }

const extent = { width: 426, height: 540, west: 6, south: 35.3, east: 19.1, north: 47.65 }
const italy: Camera = { x: extent.width / 2, y: extent.height / 2, zoom: 1 }
const cityZoom = 7
const maxZoom = 20
const googleMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY?.trim()

function project([lat, lon]: [number, number]): Point {
  return {
    x: (lon - extent.west) / (extent.east - extent.west) * extent.width,
    y: (extent.north - lat) / (extent.north - extent.south) * extent.height,
  }
}

// Limiti geografici del ritaglio Natural Earth II in EPSG:4326, anche oltre l’Italia.
const terrainTopLeft = project([52, -12])
const terrainBottomRight = project([32, 37])

function markersFor(rows: MapRow[], selectedId: string | undefined, scale: number) {
  // Il punto del centro selezionato ha precedenza quando più indicatori si sovrappongono.
  const sorted = rows.some((row) => row.id === selectedId)
    ? [...rows.filter((row) => row.id === selectedId), ...rows.filter((row) => row.id !== selectedId)]
    : rows
  const markers: Marker[] = []
  for (const row of sorted) {
    if (!row.point) continue
    const { x, y } = row.point
    const nearby = markers.find((marker) => Math.hypot(marker.x - x, marker.y - y) * scale < 49)
    if (nearby) nearby.rows.push(row)
    else markers.push({ x, y, rows: [row] })
  }
  return markers
}

function mapsHref(centre: MapCentre) {
  const name = centre.name.trim()
  const municipality = centre.city.trim()
  const query = [name, centre.address, municipality, "Italia"].filter((term, index) =>
    term && (index !== 2 || name.toLocaleLowerCase("it") !== municipality.toLocaleLowerCase("it")))
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.join(", "))}`
}

function withinMap(x: number, y: number) {
  return { x: Math.max(0, Math.min(extent.width, x)), y: Math.max(0, Math.min(extent.height, y)) }
}

export default function CentresMap({ heading, centres, origin, city, note, controls, priorityRegions, id }: CentresMapProps) {
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag>(null)
  const googleViewport = useRef<GoogleViewport>(null)
  const [googleReady, setGoogleReady] = useState(false)
  const [size, setSize] = useState({ width: 440, height: 360 })
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(0)
  const [centresPerPage, setCentresPerPage] = useState(3)
  const pendingFocus = useRef<string>(null)
  const [selectedId, setSelectedId] = useState<string>()
  const [camera, setCamera] = useState<Camera>(italy)
  const [dragging, setDragging] = useState(false)
  const rows: MapRow[] = useMemo(() => {
    const terms = normalizeCatalog(query).split(" ").filter(Boolean)
    const order = new Map(priorityRegions?.map((region, index) => [normalizeCatalog(region), index]))
    const rank = (region?: string) => order.get(normalizeCatalog(region ?? "")) ?? order.size
    return centres.filter((centre) => {
      if (!terms.length) return true
      const text = normalizeCatalog([centre.name, centre.city, centre.region, centre.address].join(" "))
      return terms.every((term) => text.includes(term))
    }).map((centre) => {
      const position = centre.coordinates ?? cityCoordinates(centre.city)
      return {
        ...centre, position,
        point: position ? project(position) : undefined,
        km: origin && position ? distanceKm(origin, position) : undefined,
      }
    }).sort((a, b) => rank(a.region) - rank(b.region)
      || (a.km ?? Infinity) - (b.km ?? Infinity)
      || a.city.localeCompare(b.city, "it") || a.name.localeCompare(b.name, "it"))
  }, [centres, origin, priorityRegions, query])
  const googleCentres = useMemo(() => rows.flatMap(({ id, name, city, position }) =>
    position ? [{ id, name, city, position }] : []), [rows])
  const rowId = (centreId: string) => `${id}-centro-${encodeURIComponent(centreId)}`
  const selected = rows.find((row) => row.id === selectedId)
  const hasOtherCityCentres = selected && rows.some((row) => row.id !== selected.id && row.city === selected.city)
  const pageCount = Math.max(1, Math.ceil(rows.length / centresPerPage))
  const visiblePage = Math.min(page, pageCount - 1)
  const firstIndex = visiblePage * centresPerPage
  const visibleRows = rows.slice(firstIndex, firstIndex + centresPerPage)
  const scale = Math.min(size.width / extent.width, size.height / extent.height) * camera.zoom
  const offset = { x: size.width / 2 - camera.x * scale, y: size.height / 2 - camera.y * scale }
  const markers = googleReady ? [] : markersFor(rows, selectedId, scale)
  const centred = selected?.point && Math.hypot(camera.x - selected.point.x, camera.y - selected.point.y) < 1

  useEffect(() => {
    const element = stage.current
    if (!element) return
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element
      if (width && height) setSize({ width, height })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const shortViewport = window.matchMedia("(max-height: 680px)")
    const updatePageSize = () => setCentresPerPage(shortViewport.matches ? 2 : 3)
    updatePageSize()
    shortViewport.addEventListener("change", updatePageSize)
    return () => shortViewport.removeEventListener("change", updatePageSize)
  }, [])

  useLayoutEffect(() => {
    if (!pendingFocus.current) return
    const item = document.getElementById(pendingFocus.current)
    if (!item) return
    pendingFocus.current = null
    item.focus({ preventScroll: true })
  }, [visiblePage, selectedId])

  useLayoutEffect(() => {
    setPage(0)
    setSelectedId(undefined)
    setCamera(italy)
    googleViewport.current?.reset()
  }, [heading])

  function searchCentres(value: string, keepSelection = false) {
    setQuery(value)
    setPage(0)
    if (!keepSelection) reset()
  }

  function activate(row: MapRow, revealInList = false) {
    if (row.id === selectedId && row.position) googleViewport.current?.centre(row.position)
    setSelectedId(row.id)
    if (row.point) {
      const point = row.point
      setCamera((current) => ({ ...point, zoom: Math.max(current.zoom, cityZoom) }))
    }
    if (revealInList) {
      const target = rowId(row.id)
      const item = document.getElementById(target)
      if (item) item.focus({ preventScroll: true })
      else {
        pendingFocus.current = target
        setPage(Math.floor(rows.indexOf(row) / centresPerPage))
      }
    }
  }

  function adjustZoom(factor: number) {
    if (googleReady) {
      googleViewport.current?.zoomBy(factor > 1 ? 1 : -1)
      return
    }
    setCamera((current) => {
      const zoom = Math.max(1, Math.min(maxZoom, current.zoom * factor))
      return zoom === 1 ? italy : { ...current, zoom }
    })
  }

  function reset() {
    setSelectedId(undefined)
    setCamera(italy)
    googleViewport.current?.reset()
  }

  function moveMap(event: KeyboardEvent<HTMLDivElement>) {
    if (googleReady || event.target !== event.currentTarget) return
    if (event.key === "Home") reset()
    else if (event.key === "+" || event.key === "=") adjustZoom(1.7)
    else if (event.key === "-") adjustZoom(1 / 1.7)
    else {
      const distance = 48 / scale
      const x = event.key === "ArrowLeft" ? -distance : event.key === "ArrowRight" ? distance : 0
      const y = event.key === "ArrowUp" ? -distance : event.key === "ArrowDown" ? distance : 0
      if ((!x && !y) || camera.zoom === 1) return
      setCamera((current) => ({ ...withinMap(current.x + x, current.y + y), zoom: current.zoom }))
    }
    event.preventDefault()
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (googleReady || camera.zoom === 1 || event.button !== 0 || (event.target as Element).closest("button")) return
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, camera }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || start.pointerId !== event.pointerId) return
    const { x, y, zoom } = start.camera
    setCamera({ ...withinMap(x - (event.clientX - start.x) / scale, y - (event.clientY - start.y) / scale), zoom })
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setDragging(false)
  }

  return (
    <section className={styles.section} aria-labelledby={`${id}-titolo`}>
      <h3 id={`${id}-titolo`}><MapPin size={21} aria-hidden="true" />{heading}</h3>
      <div className={styles.controls}>
        {controls}
        <div className={styles.mapActions} role="group" aria-label="Comandi della mappa">
          <button type="button" aria-label="Riduci lo zoom" disabled={!googleReady && camera.zoom === 1} onClick={() => adjustZoom(1 / 1.7)}>
            <Minus size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Aumenta lo zoom" disabled={!googleReady && camera.zoom === maxZoom} onClick={() => adjustZoom(1.7)}>
            <Plus size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={reset} disabled={!googleReady && camera.zoom === 1 && !selected}>Vista Italia</button>
        </div>
      </div>
      <div className={styles.layout}>
        <div className={styles.results}>
          <label className={styles.search}>
            <Search size={18} aria-hidden="true" />
            <span className="visually-hidden">Cerca un centro, un comune o una regione</span>
            <input type="search" value={query} onChange={(event) => searchCentres(event.target.value)}
              placeholder="Cerca centro, comune o regione" aria-controls={`${id}-elenco`} />
          </label>
          <ul id={`${id}-elenco`} className={styles.centres} aria-label="Elenco dei centri">
            {visibleRows.map((centre) => (
              <li key={centre.id} className={styles.centre} data-active={centre.id === selectedId || undefined}>
                <button
                  id={rowId(centre.id)}
                  type="button"
                  className={styles.centreButton}
                  aria-controls={`${id}-mappa`}
                  aria-pressed={centre.id === selectedId}
                  onClick={() => activate(centre)}
                >
                  <MapPin size={19} aria-hidden="true" className={styles.centrePin} />
                  <span>
                    <strong title={centre.name}>{centre.name}</strong>
                    <span className="fine">
                      {[centre.city, centre.region, centre.label, centre.km !== undefined ? `circa ${centre.km} km` : undefined].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
                <div className={styles.links}>
                  {!centre.areaOnly && <a
                    className="link"
                    aria-label={`Apri ${centre.name} su Google Maps`}
                    href={mapsHref(centre)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >Apri in Maps <ArrowUpRight size={16} aria-hidden="true" /></a>}
                  {centre.href?.startsWith("#") && <a className="link" href={centre.href}>Studi della scheda</a>}
                  {centre.href?.startsWith("/") && !centre.href.startsWith("//") && (
                    <Link className="link" href={centre.href} prefetch={false}>Scheda del centro</Link>
                  )}
                  {centre.source && (
                    <a className="link" href={centre.source.href} title={centre.source.label} aria-label={centre.source.label}
                      target="_blank" rel="noopener noreferrer">Fonte ufficiale <ArrowUpRight size={14} aria-hidden="true" /></a>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {!rows.length && <p role="status">{query.trim() ? "Nessun centro corrisponde alla ricerca." : "Nessun centro da mostrare per questa ricerca."}</p>}
          {rows.length > 0 && <div className={styles.pagination}>
            <p className="fine" role="status">{firstIndex + 1}–{firstIndex + visibleRows.length} di {rows.length} centri</p>
            {pageCount > 1 && <div className={styles.mapActions} role="group" aria-label="Pagine dei centri">
              <button type="button" aria-label="Centri precedenti" disabled={visiblePage === 0} onClick={() => setPage(visiblePage - 1)}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Centri successivi" disabled={visiblePage + 1 === pageCount} onClick={() => setPage(visiblePage + 1)}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>}
          </div>}
        </div>

        <figure className={styles.figure} aria-label="Mappa dei centri in Italia">
          <div className={styles.stageFrame}>
            <p className={styles.mapStatus} role="status">
              {centred && selected ? selected.city : googleReady ? "Italia" : camera.zoom === 1 ? "Italia" : "Vista ingrandita"}
            </p>
            <div
              ref={stage}
              id={`${id}-mappa`}
              className={styles.stage}
              role="region"
              aria-label="Mappa geografica interattiva"
              aria-describedby={`${id}-mappa-istruzioni`}
              tabIndex={googleReady ? undefined : 0}
              data-zoomed={!googleReady && camera.zoom > 1 || undefined}
              data-dragging={dragging || undefined}
              onKeyDown={moveMap}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
            >
              {!googleReady && <div
                className={styles.terrain}
                style={{
                  width: terrainBottomRight.x - terrainTopLeft.x,
                  height: terrainBottomRight.y - terrainTopLeft.y,
                  transform: `translate(${offset.x + terrainTopLeft.x * scale}px, ${offset.y + terrainTopLeft.y * scale}px) scale(${scale})`,
                }}
                aria-hidden="true"
              />}
              {markers.map((marker) => {
                const [first] = marker.rows
                const count = marker.rows.length
                const cities = [...new Set(marker.rows.map((row) => row.city))].join(", ")
                const active = marker.rows.some((row) => row.id === selectedId)
                const x = offset.x + marker.x * scale
                const y = offset.y + marker.y * scale
                const visible = x >= 18 && x <= size.width - 18 && y >= 18 && y <= size.height - 18
                const label = count === 1 ? `Mostra ${first.name} a ${first.city} nell’elenco` : `Ingrandisci ${cities}, ${count} centri`
                return (
                  <button
                    key={first.id}
                    className={styles.marker}
                    type="button"
                    style={{ left: `${x}px`, top: `${y}px` }}
                    aria-label={label}
                    aria-controls={`${id}-elenco`}
                    aria-pressed={active}
                    aria-hidden={!visible}
                    tabIndex={visible ? 0 : -1}
                    onClick={() => activate(first, true)}
                  >
                    <span className={styles.pinFace} aria-hidden="true">{count > 1 ? count : <MapPin size={17} />}</span>
                    {active && <span className={styles.pinLabel} aria-hidden="true">{first.city}</span>}
                  </button>
                )
              })}
              {googleMapsKey && (
                <GoogleCentresMap apiKey={googleMapsKey} centres={googleCentres} selectedId={selectedId} ready={googleReady}
                  ref={googleViewport} onReady={setGoogleReady} onChoose={(centreId) => {
                    const row = rows.find(({ id }) => id === centreId)
                    if (row) activate(row, true)
                  }} />
              )}
            </div>

          </div>
          <span className="visually-hidden" id={`${id}-mappa-istruzioni`}>Seleziona un centro per ingrandire la mappa. Usa il mouse o le frecce per spostarti.</span>
          {selected && (
            <figcaption className={`fine ${styles.caption}`}>
              <div className={styles.selection}>
                <p title={[selected.name, selected.address].filter(Boolean).join(" · ")}>
                  <strong>{selected.name}</strong>{selected.address && ` · ${selected.address}`}
                  {!selected.point && " · Posizione non disponibile"}
                </p>
                <div className={styles.links}>
                  {selected.coordinateSource && <a href={selected.coordinateSource.href} target="_blank" rel="noopener noreferrer">Coordinate del presidio</a>}
                  {hasOtherCityCentres && normalizeCatalog(query) !== normalizeCatalog(selected.city) && (
                    <button className="link" type="button" onClick={() => searchCentres(selected.city, true)}>Centri di {selected.city}</button>
                  )}
                </div>
              </div>
            </figcaption>
          )}
        </figure>
      </div>
      {(note || origin) && <p className={`fine ${styles.note}`}>
        {note}{note && origin && " "}
        {origin && `Distanze indicative in linea d’aria${city ? ` dal centro di ${city}` : ""}.`}
      </p>}
    </section>
  )
}
