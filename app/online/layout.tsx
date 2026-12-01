import type { Metadata } from "next"
import type { ReactNode } from "react"
import Gate from "../gate"

export const metadata: Metadata = { title: "Farmaci online sicuri" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return <Gate allow={["cittadino"]}>{children}</Gate>
}
