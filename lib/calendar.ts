/**
 * Promemoria nel calendario del telefono: file .ics generato nel browser, nessun server, nessun account.
 * Standard iCalendar (RFC 5545) con un allarme qualche giorno prima.
 */
export type Reminder = { title: string; date: string; daysBefore: number; note?: string }

const pad = (n: number) => String(n).padStart(2, "0")
const escape = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value)
}

export function buildIcs(reminder: Reminder, now = new Date()): string {
  if (!isValidDate(reminder.date)) throw new Error("Data non valida")
  const day = reminder.date.replace(/-/g, "")
  const next = new Date(`${reminder.date}T00:00:00Z`)
  next.setUTCDate(next.getUTCDate() + 1)
  const end = `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`
  const days = Math.max(0, Math.min(60, Math.round(reminder.daysBefore)))
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Filo Verde//Promemoria//IT",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${day}-${stamp}@filo-verde`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escape(reminder.title.slice(0, 120))}`,
    `DESCRIPTION:${escape((reminder.note ?? "Promemoria creato con Filo Verde. Per dubbi chiedi al medico o alla tua ASL.").slice(0, 500))}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(reminder.title.slice(0, 120))}`,
    `TRIGGER:-P${days}D`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n")
}
