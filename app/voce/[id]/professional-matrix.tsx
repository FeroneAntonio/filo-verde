import { displayTitle } from "@/lib/catalog-types"
import type { IngredientTimeline } from "@/lib/molecule-progress"
import styles from "./ingredient-progress.module.css"

const pathways: Record<IngredientTimeline["status"], string> = {
  SSN_AVAILABLE: "Rimborso SSN documentato",
  EMA_APPROVED_PENDING_IT: "Accesso anticipato da valutare",
  EMA_AUTHORISED_IT_UNVERIFIED: "Autorizzazione UE · stato AIFA da verificare",
  CLINICAL_TRIAL_ONLY: "Ricerca clinica",
  REFERENCE_CENTERS_ONLY: "Centri di riferimento",
  AIFA_LISTED: "Presente nelle liste AIFA",
  REGULATORY_UNVERIFIED: "Stato da verificare",
}

export default function ProfessionalMatrix({ rows, onSelect }: {
  rows: readonly { id: string; item: IngredientTimeline }[]
  onSelect: (id: string) => void
}) {
  return (
    <section className={styles.matrix} aria-labelledby="titolo-quadro-operativo">
      <h3 id="titolo-quadro-operativo">Quadro operativo per indicazione</h3>
      <table>
        <thead><tr>
          <th scope="col">Principio attivo</th>
          <th scope="col">Stato e procedura</th>
          <th scope="col">Studi in reclutamento</th>
        </tr></thead>
        <tbody>
          {rows.map(({ id, item }) => {
            const recruiting = item.trials?.filter((study) => study.overallStatus === "RECRUITING") ?? []
            const instrument = item.professional?.instrument
            return (
              <tr key={id}>
                <th scope="row">
                  <button type="button" className="link" onClick={() => onSelect(id)}>{displayTitle(item.inn)}</button>
                  {item.indication && <small>{item.indication}</small>}
                </th>
                <td>
                  {pathways[item.status]}{item.className && ` · ${item.className}`}
                  {instrument && <small>{instrument.label}</small>}
                </td>
                <td>
                  {recruiting.length ? recruiting.slice(0, 3).map((study) => study.id).join(", ") : "Nessuno nei dati collegati"}
                  {recruiting.length > 3 && ` e altri ${recruiting.length - 3}`}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
