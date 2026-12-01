import { europeCountries, type TrialReport } from "@/lib/trials"
import styles from "./country-chart.module.css"

const comparisonOrder = ["France", "Germany", "Spain", "Netherlands", "Belgium"]
const integerFormat = new Intl.NumberFormat("it-IT")

export default function CountryChart({ report }: { report: TrialReport }) {
  const europeTotals = new Map(report.europe.map(({ country, total }) => [country, total]))
  const rows = [
    { name: "Italia", total: report.italyTotal },
    ...comparisonOrder.map((country) => ({
      name: europeCountries.find((item) => item.country === country)?.italian ?? country,
      total: europeTotals.get(country),
    })),
  ]
  const max = Math.max(1, ...rows.map(({ total }) => total ?? 0))

  return (
    <figure className={`status-case ${styles.chart}`}>
      <figcaption><h3>Studi in reclutamento per Paese</h3></figcaption>
      <ul className={styles.rows} role="list">
        {rows.map(({ name, total }) => (
          <li key={name}>
            <span className={styles.country}>{name}</span>
            <strong className={styles.value}>
              {total === undefined ? "Dato non disponibile" : integerFormat.format(total)}
            </strong>
            {total !== undefined && <meter className={styles.bar} min={0} max={max} value={total} aria-hidden="true" />}
          </li>
        ))}
      </ul>
      <p className="fine">I conteggi usano lo stato complessivo degli studi. Uno studio può comparire in più Paesi e le singole sedi possono avere stati diversi.</p>
    </figure>
  )
}
