import type { ReactNode } from "react"
import Gate from "../gate"

// Il titolo arriva dalla pagina della voce; qui solo l'accesso riservato.
export default function SectionLayout({ children }: { children: ReactNode }) {
  return <Gate allow={["cittadino", "professionista"]}>{children}</Gate>
}
