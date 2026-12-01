/**
 * PDF A4 della scheda per la visita, disegnato apposta per il medico e generato nel browser:
 * nessun dato lascia il dispositivo. pdf-lib e fontkit si caricano solo quando serve.
 */
import type { PDFFont, PDFPage, RGB } from "pdf-lib"

export type VisitQuestion = { question: string; context: string }
export type VisitStudy = { id: string; phase: string }
export type VisitData = {
  patient?: { name: string; place: string }
  topics: string[]
  questions: VisitQuestion[]
  studies: VisitStudy[]
  consulted: string
  createdAt: Date
}

const A4 = { width: 595.28, height: 841.89 }
const margin = 48
const cross = "M12 4.5 Q12 3 13.5 3 L18.5 3 Q20 3 20 4.5 L20 12 L27.5 12 Q29 12 29 13.5 L29 18.5 Q29 20 27.5 20 L20 20 L20 27.5 Q20 29 18.5 29 L13.5 29 Q12 29 12 27.5 L12 20 L4.5 20 Q3 20 3 18.5 L3 13.5 Q3 12 4.5 12 L12 12 Z"

export async function buildVisitPdf(data: VisitData): Promise<Uint8Array> {
  const [{ PDFDocument, rgb }, { default: fontkit }] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")])
  const color = (hex: string): RGB => rgb(...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]))
  const ink = color("#13261e"), muted = color("#485c54"), green = color("#007a4d"), dark = color("#005f3c")
  const tint = color("#e8f6ef"), tint2 = color("#cdeedd"), line = color("#c9d6cf"), lime = color("#b9f46c"), white = rgb(1, 1, 1)

  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const load = (file: string) => fetch(`/fonts/${file}`).then((response) => response.arrayBuffer())
  const [regularBytes, boldBytes] = await Promise.all([load("AtkinsonHyperlegible-Regular.ttf"), load("AtkinsonHyperlegible-Bold.ttf")])
  const regular = await pdf.embedFont(regularBytes, { subset: true })
  const bold = await pdf.embedFont(boldBytes, { subset: true })
  const date = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(data.createdAt)
  pdf.setTitle(`Scheda per la visita · ${date}`)
  pdf.setAuthor("Filo Verde")
  pdf.setSubject("Domande e riferimenti da portare al medico")
  pdf.setCreator("Filo Verde")

  const contentWidth = A4.width - margin * 2
  let page: PDFPage = pdf.addPage([A4.width, A4.height])
  let y = 0

  function wrap(text: string, font: PDFFont, size: number, width: number) {
    const lines: string[] = []
    let current = ""
    for (const word of text.split(/\s+/u)) {
      const next = current ? `${current} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width) current = next
      else { if (current) lines.push(current); current = word }
    }
    if (current) lines.push(current)
    return lines
  }

  function text(value: string, x: number, size: number, font = regular, fill = ink) {
    page.drawText(value, { x, y, size, font, color: fill })
  }

  function logo(x: number, top: number, size: number, stroke: RGB) {
    page.drawSvgPath(cross, { x, y: top, scale: size / 32, borderColor: stroke, borderWidth: 2.6 })
  }

  // Pagine successive: intestazione sottile con il nome, per non perdere il filo se i fogli si separano.
  function newPage() {
    page = pdf.addPage([A4.width, A4.height])
    page.drawRectangle({ x: 0, y: A4.height - 6, width: A4.width, height: 6, color: green })
    y = A4.height - 34
    logo(margin, y + 14, 16, green)
    page.drawText("Filo Verde · Scheda per la visita", { x: margin + 24, y, size: 10, font: bold, color: green })
    if (data.patient) {
      const who = data.patient.name
      page.drawText(who, { x: A4.width - margin - regular.widthOfTextAtSize(who, 10), y, size: 10, font: regular, color: muted })
    }
    y -= 28
  }

  function ensure(height: number) {
    if (y - height < 84) newPage()
  }

  function sectionTitle(title: string) {
    ensure(48)
    y -= 8
    page.drawRectangle({ x: margin, y: y - 3, width: 4, height: 18, color: green })
    text(title, margin + 14, 15, bold)
    y -= 26
  }

  // Intestazione della prima pagina: fascia verde con logo a filo.
  page.drawRectangle({ x: 0, y: A4.height - 118, width: A4.width, height: 118, color: dark })
  page.drawRectangle({ x: A4.width * .62, y: A4.height - 118, width: A4.width * .38, height: 118, color: green })
  page.drawRectangle({ x: 0, y: A4.height - 122, width: A4.width, height: 4, color: lime })
  logo(margin, A4.height - 40, 40, white)
  page.drawText("Filo Verde", { x: margin + 52, y: A4.height - 66, size: 20, font: bold, color: white })
  page.drawText("Scheda per la visita", { x: margin, y: A4.height - 100, size: 13, font: regular, color: tint })
  const created = `Creata il ${date}`
  page.drawText(created, { x: A4.width - margin - bold.widthOfTextAtSize(created, 11), y: A4.height - 66, size: 11, font: bold, color: white })
  const hint = "Domande e riferimenti da rivedere insieme"
  page.drawText(hint, { x: A4.width - margin - regular.widthOfTextAtSize(hint, 9.5), y: A4.height - 82, size: 9.5, font: regular, color: tint })
  y = A4.height - 158

  // Riquadro dei dati, precompilato dove possibile e con spazi da completare a mano.
  const boxHeight = 112
  page.drawRectangle({ x: margin, y: y - boxHeight, width: contentWidth, height: boxHeight, color: tint, borderColor: tint2, borderWidth: 1 })
  const column = contentWidth / 2
  const fields: [string, string | null][] = [
    ["Persona", data.patient?.name ?? null],
    ["Comune e regione", data.patient?.place ?? null],
    ["Medico o centro", null],
    ["Data della visita", null],
  ]
  fields.forEach(([label, value], index) => {
    const x = margin + 16 + (index % 2) * column
    const rowY = y - 26 - Math.floor(index / 2) * 44
    page.drawText(label.toUpperCase(), { x, y: rowY, size: 8, font: bold, color: muted })
    if (value) page.drawText(value, { x, y: rowY - 17, size: 12.5, font: bold, color: ink })
    else page.drawLine({ start: { x, y: rowY - 19 }, end: { x: x + column - 40, y: rowY - 19 }, thickness: .8, color: line })
  })
  if (data.patient) {
    page.drawText("Dati del profilo di prova (accesso simulato).", { x: margin + 16, y: y - boxHeight + 10, size: 8, font: regular, color: muted })
  }
  y -= boxHeight + 30

  // Argomenti come etichette.
  if (data.topics.length) {
    sectionTitle("Argomenti della visita")
    let x = margin
    for (const topic of data.topics) {
      const width = bold.widthOfTextAtSize(topic, 10) + 20
      if (x + width > A4.width - margin) { x = margin; y -= 28 }
      page.drawRectangle({ x, y: y - 7, width, height: 22, color: tint, borderColor: tint2, borderWidth: 1 })
      page.drawText(topic, { x: x + 10, y, size: 10, font: bold, color: dark })
      x += width + 8
    }
    y -= 34
  }

  // Domande numerate, con righe per la risposta o le note del medico.
  sectionTitle("Domande da fare")
  data.questions.forEach((item, index) => {
    const lines = wrap(item.question, bold, 11.5, contentWidth - 40)
    const height = lines.length * 16 + 18 + 2 * 20 + 18
    ensure(height)
    page.drawCircle({ x: margin + 12, y: y + 4, size: 12, color: green })
    const number = String(index + 1)
    page.drawText(number, { x: margin + 12 - bold.widthOfTextAtSize(number, 11) / 2, y: y, size: 11, font: bold, color: white })
    for (const value of lines) { text(value, margin + 34, 11.5, bold); y -= 16 }
    text(item.context, margin + 34, 9, regular, muted)
    y -= 12
    for (let row = 0; row < 2; row += 1) {
      y -= 20
      page.drawLine({ start: { x: margin + 34, y }, end: { x: A4.width - margin, y }, thickness: .6, color: line })
    }
    page.drawText("Risposta o note del medico", { x: A4.width - margin - regular.widthOfTextAtSize("Risposta o note del medico", 7.5), y: y + 44, size: 7.5, font: regular, color: muted })
    y -= 22
  })

  // Riferimenti: studi citati e fonti.
  sectionTitle("Riferimenti")
  for (const study of data.studies) {
    ensure(34)
    text(`Studio ${study.id} · ${study.phase}`, margin, 10.5, bold)
    y -= 14
    text(`clinicaltrials.gov/study/${study.id}`, margin, 9.5, regular, green)
    y -= 20
  }
  for (const value of wrap(`Fonti pubbliche consultate il ${data.consulted}: ClinicalTrials.gov, Ministero della Salute, AIFA, EMA, ISS. Elenco completo in Filo Verde, sezione «Fonti dei dati». Partecipare a uno studio lo valuta il centro insieme al medico.`, regular, 9.5, contentWidth)) {
    ensure(16)
    text(value, margin, 9.5, regular, muted)
    y -= 14
  }

  // Piè di pagina su ogni foglio, con numero di pagina.
  const pages = pdf.getPages()
  pages.forEach((sheet, index) => {
    sheet.drawLine({ start: { x: margin, y: 56 }, end: { x: A4.width - margin, y: 56 }, thickness: .6, color: line })
    sheet.drawText("Filo Verde orienta e non sostituisce il medico. In emergenza chiama il 112.", { x: margin, y: 40, size: 8.5, font: bold, color: ink })
    sheet.drawText("Generata sul tuo dispositivo: nessun dato è stato inviato o salvato.", { x: margin, y: 28, size: 8, font: regular, color: muted })
    const label = `Pagina ${index + 1} di ${pages.length}`
    sheet.drawText(label, { x: A4.width - margin - regular.widthOfTextAtSize(label, 8.5), y: 40, size: 8.5, font: regular, color: muted })
  })

  return pdf.save()
}
