import type { Metadata } from "next"
import type { ReactNode } from "react"
import Gate from "../gate"

export const metadata: Metadata = { title: "Accesso precoce" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return <Gate allow={["professionista"]}>{children}</Gate>
}
