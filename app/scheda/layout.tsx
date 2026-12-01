import type { Metadata } from "next"
import type { ReactNode } from "react"
import Gate from "../gate"

export const metadata: Metadata = { title: "La mia scheda per il medico" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return <Gate allow={["cittadino"]}>{children}</Gate>
}
