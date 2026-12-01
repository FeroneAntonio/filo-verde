"use client"

import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react"
import styles from "./centres-map.module.css"

export type GoogleCentre = { id: string; name: string; city: string; position: [number, number] }
export type GoogleViewport = { zoomBy: (delta: number) => void; reset: () => void; centre: (position: [number, number]) => void }

type MapsWindow = Window & { filoVerdeMapsReady?: () => void; gm_authFailure?: () => void }
type GoogleCentresMapProps = {
  apiKey: string
  centres: GoogleCentre[]
  selectedId?: string
  ready: boolean
  onReady: (ready: boolean) => void
  onChoose: (id: string) => void
  ref: Ref<GoogleViewport>
}

const italyBounds = { north: 47.40, south: 35.40, east: 18.80, west: 6.50 }
const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID"
const authenticationFailures = new Set<() => void>()
let mapsLoading: Promise<void> | undefined
let rejectedByGoogle = false

function loadMaps(apiKey: string) {
  if (mapsLoading) return mapsLoading
  mapsLoading = new Promise((resolve, reject) => {
    const globals = window as MapsWindow
    const script = document.createElement("script")
    const nonce = document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce
    if (nonce) {
      script.nonce = nonce
      // Google usa il primo stile con nonce come riferimento per i propri stili.
      if (!document.querySelector("style[nonce]")) {
        const style = document.createElement("style")
        style.nonce = nonce
        document.head.append(style)
      }
    }
    const parameters = new URLSearchParams({
      key: apiKey, loading: "async", callback: "filoVerdeMapsReady", v: "weekly", libraries: "marker",
      language: "it", region: "IT", auth_referrer_policy: "origin",
    })
    script.src = `https://maps.googleapis.com/maps/api/js?${parameters}`
    script.async = true
    script.referrerPolicy = "origin"
    const fail = () => {
      window.clearTimeout(timeout)
      reject(new Error("Google Maps non disponibile"))
    }
    const timeout = window.setTimeout(fail, 8000)
    globals.filoVerdeMapsReady = () => {
      window.clearTimeout(timeout)
      resolve()
    }
    globals.gm_authFailure = () => {
      rejectedByGoogle = true
      fail()
      for (const handler of authenticationFailures) handler()
    }
    script.onerror = fail
    document.head.append(script)
  })
  return mapsLoading
}

function centreMap(map: google.maps.Map, [lat, lng]: [number, number]) {
  map.setZoom(Math.max(map.getZoom() ?? 0, 12))
  map.panTo({ lat, lng })
}

export default function GoogleCentresMap({ apiKey, centres, selectedId, ready, onReady, onChoose, ref }: GoogleCentresMapProps) {
  const host = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map>()
  const choose = useEffectEvent(onChoose)

  useImperativeHandle(ref, () => ({
    zoomBy: (delta) => { if (map) map.setZoom(Math.max(4, Math.min(19, (map.getZoom() ?? 5) + delta))) },
    reset: () => map?.fitBounds(italyBounds, 18),
    centre: (position) => { if (map) centreMap(map, position) },
  }), [map])

  useEffect(() => {
    const element = host.current
    if (!element || rejectedByGoogle) return
    let active = true
    let instance: google.maps.Map | undefined
    let tileListener: google.maps.MapsEventListener | undefined
    let tileTimeout: number | undefined
    const release = () => {
      tileListener?.remove()
      window.clearTimeout(tileTimeout)
      if (instance) google.maps.event.clearInstanceListeners(instance)
      element.replaceChildren()
    }
    const fail = () => {
      if (!active) return
      onReady(false)
      setMap(undefined)
      release()
    }
    authenticationFailures.add(fail)
    loadMaps(apiKey).then(() => {
      if (!active || rejectedByGoogle) return
      instance = new google.maps.Map(element, {
        center: { lat: 41.8, lng: 12.6 }, zoom: 5, maxZoom: 19, minZoom: 4, mapId,
        renderingType: google.maps.RenderingType.RASTER, gestureHandling: "cooperative",
        mapTypeControl: false, streetViewControl: false, fullscreenControl: false, zoomControl: false,
        clickableIcons: false,
      })
      if (rejectedByGoogle) {
        fail()
        return
      }
      setMap(instance)
      tileListener = google.maps.event.addListenerOnce(instance, "tilesloaded", () => {
        window.clearTimeout(tileTimeout)
        if (active && !rejectedByGoogle) onReady(true)
      })
      tileTimeout = window.setTimeout(fail, 10000)
      instance.fitBounds(italyBounds, 18)
    }).catch(fail)
    return () => {
      active = false
      authenticationFailures.delete(fail)
      release()
    }
  }, [apiKey, onReady])

  useEffect(() => {
    if (!map) return
    const groups = new Map<string, GoogleCentre[]>()
    for (const centre of centres) {
      const key = centre.position.join(",")
      const group = groups.get(key)
      if (group) group.push(centre)
      else groups.set(key, [centre])
    }
    const markers = Array.from(groups.values(), (group) => {
      const selected = group.find(({ id }) => id === selectedId)
      const { id, name, city, position: [lat, lng] } = selected ?? group[0]
      const marker = new google.maps.marker.AdvancedMarkerElement({
        map, position: { lat, lng }, gmpClickable: true,
        title: group.length === 1 ? `${name} · ${city}` : `${city} · ${group.length} centri`,
        collisionBehavior: selected ? "REQUIRED" : "OPTIONAL_AND_HIDES_LOWER_PRIORITY",
        zIndex: selected ? 1000 : 1,
      })
      const pin = new google.maps.marker.PinElement({
        background: selected ? "#b9f46c" : "#084936",
        borderColor: selected ? "#084936" : "#fff",
        glyphColor: selected ? "#084936" : "#fff",
        glyphText: group.length > 1 ? String(group.length) : undefined,
        scale: selected ? 1.15 : 0.9,
      })
      marker.append(pin)
      marker.addEventListener("gmp-click", () => choose(id))
      return marker
    })
    return () => { for (const marker of markers) marker.map = null }
  }, [map, centres, selectedId])

  useEffect(() => {
    const selected = centres.find(({ id }) => id === selectedId)
    if (map && selected) centreMap(map, selected.position)
  }, [map, centres, selectedId])

  return <div ref={host} className={styles.googleMap} data-ready={ready || undefined} inert={!ready} aria-hidden={!ready} />
}
