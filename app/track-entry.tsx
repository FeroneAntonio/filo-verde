"use client"

import { useEffect } from "react"
import { useApp } from "./providers"

/** Ricorda l'ultima voce del catalogo aperta, per il riquadro della tua area. Non disegna nulla. */
export default function TrackEntry({ id, title }: { id: string; title: string }) {
  const { track } = useApp()
  useEffect(() => { track({ entry: { id, title } }) }, [id, title, track])
  return null
}
