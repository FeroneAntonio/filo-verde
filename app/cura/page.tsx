import type { Metadata } from "next"
import CureFlow from "./flow"

export const metadata: Metadata = { title: "Arrivare alla cura" }

export default function Cure() {
  return <CureFlow />
}
