import type { Metadata } from "next"
import type { ReactNode } from "react"
import Gate from "../gate"

export const metadata: Metadata = { title: "La mia area" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return <Gate allow={["cittadino", "professionista"]}>{children}</Gate>
}
