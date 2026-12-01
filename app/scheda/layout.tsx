import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = { title: "Scheda per il medico" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children
}
