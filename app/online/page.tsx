import type { Metadata } from "next"
import Online from "./online"

export const metadata: Metadata = { title: "Farmaci online sicuri" }

export default function Page() {
  return <Online />
}
