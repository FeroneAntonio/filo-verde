import type { Metadata } from "next"
import localFont from "next/font/local"
import { headers } from "next/headers"
import Link from "next/link"
import Header from "./header"
import { Providers } from "./providers"
import "./globals.css"

// Atkinson Hyperlegible: carattere disegnato per la massima leggibilità, anche con ipovisione.
const sans = localFont({
  src: [
    { path: "./fonts/AtkinsonHyperlegible-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/AtkinsonHyperlegible-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-sans",
})
const serif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.ttf", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  adjustFontFallback: "Times New Roman",
})

export const metadata: Metadata = {
  title: { default: "Filo Verde · Il filo che ti accompagna fino alla cura", template: "%s · Filo Verde" },
  description: "Studi clinici dai registri pubblici spiegati in parole semplici, aiuto pratico per curarsi lontano da casa e un controllo prima di comprare medicinali online. Accanto al medico, mai al suo posto.",
}

export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Leggere le intestazioni rende la pagina dinamica: serve perché Next applichi il nonce CSP del proxy.
  await headers()
  return (
    <html lang="it" className={`${sans.variable} ${serif.variable}`} data-easy="off">
      <body>
        <Providers>
          <a className="skip" href="#contenuto">Vai al contenuto</a>
          <Header />
          <main id="contenuto" tabIndex={-1}>{children}</main>
          <footer className="site-footer">
            <div className="shell footer">
              <p><strong>Filo Verde orienta, non sostituisce il medico.</strong> Per ogni dubbio chiedi al medico, al farmacista o ai servizi del SSN. In emergenza chiama il <a href="tel:112">112</a>.</p>
              <p className="footer-links"><Link href="/privacy">Privacy e sicurezza</Link> · <a href="https://github.com/FeroneAntonio/filo-verde" target="_blank" rel="noopener noreferrer">Codice aperto (licenza non commerciale)</a></p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
