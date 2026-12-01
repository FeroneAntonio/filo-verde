import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = { title: "Area professionisti" }

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children
}
