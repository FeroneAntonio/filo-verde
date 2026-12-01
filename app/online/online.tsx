"use client"

import { useEffect, useState } from "react"
import { Gamepad2, ScanSearch } from "lucide-react"
import { Term } from "../ui"
import { Tabs } from "../tabs"
import { PageHead } from "../page-head"
import SiteChecker from "./site-checker"
import Training from "./training"

const tabs = [
  { id: "sito", label: "Verifica sito", icon: <ScanSearch aria-hidden="true" size={20} /> },
  { id: "allenati", label: "Allenati", icon: <Gamepad2 aria-hidden="true" size={20} /> },
] as const
type Tab = (typeof tabs)[number]["id"]

export default function Online() {
  const [tab, setTab] = useState<Tab>("sito")

  useEffect(() => {
    if (location.hash === "#allenati") setTab("allenati")
  }, [])

  return (
    <div className="shell page">
      <PageHead current="Farmaci online sicuri" title={<>Prima di comprare, <em>un controllo.</em></>}
        lead={<>In Italia i venditori autorizzati possono vendere online solo <Term name="Farmaco SOP/OTC">medicinali senza ricetta</Term>. Gli integratori alimentari seguono regole diverse. Qui puoi riconoscere segnali da verificare prima di acquistare.</>} />

      <Tabs label="Strumenti" items={tabs} active={tab} onSelect={setTab}>
        {(id, active) => active && (id === "sito" ? <SiteChecker /> : <Training />)}
      </Tabs>
    </div>
  )
}
