import { trialSnapshotSummary } from "@/lib/catalog"
import Dashboard from "./dashboard"

export default function Area() {
  const { date, total } = trialSnapshotSummary()
  const day = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date))
  return <Dashboard trials={total} trialsDate={day} />
}
