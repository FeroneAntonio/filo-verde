import type { Metadata } from "next"
import { Bricolage_Grotesque } from "next/font/google"
import localFont from "next/font/local"
import { headers } from "next/headers"
import Link from "next/link"
import Header from "./header"
import SheetDock from "./sheet-dock"
import { Logo } from "./logo"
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
// Bricolage Grotesque solo per la scritta del marchio: Next lo scarica al build e lo serve dal nostro dominio.
const brand = Bricolage_Grotesque({ subsets: ["latin"], weight: ["700"], variable: "--font-brand" })

export const metadata: Metadata = {
  title: { default: "Filo Verde · Il filo che ti accompagna fino alla cura", template: "%s · Filo Verde" },
  description: "Studi clinici dai registri pubblici spiegati in parole semplici, aiuto pratico per curarsi lontano da casa e un controllo prima di comprare medicinali online. Accanto al medico, mai al suo posto.",
}

export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Leggere le intestazioni rende la pagina dinamica: serve perché Next applichi il nonce CSP del proxy.
  await headers()
  return (
    <html lang="it" className={`${sans.variable} ${brand.variable}`} data-easy="off">
      <body>
        <Providers>
          <a className="skip" href="#contenuto">Vai al contenuto</a>
          <Header />
          <main id="contenuto" tabIndex={-1}>{children}</main>
          <SheetDock />
          <footer className="site-footer">
            <div className="shell footer">
              <div className="footer-brand">
                <Link className="wordmark" href="/"><Logo size={40} tone="white" /><span><strong>Filo Verde</strong></span></Link>
                <p><strong>Filo Verde orienta, non sostituisce il medico.</strong> Per ogni dubbio chiedi al medico, al farmacista o ai servizi del SSN.</p>
                <p>In emergenza chiama il <a href="tel:112">112</a>.</p>
              </div>
              <nav aria-labelledby="footer-sezioni">
                <h2 id="footer-sezioni">Sezioni</h2>
                <ul>
                  <li><Link href="/cura">Percorso di cura</Link></li>
                  <li><Link href="/online">Farmaci online sicuri</Link></li>
                  <li><Link href="/medico">Accesso precoce (professionisti)</Link></li>
                  <li><Link href="/scheda">La mia scheda per il medico</Link></li>
                </ul>
              </nav>
              <nav aria-labelledby="footer-info">
                <h2 id="footer-info">Informazioni</h2>
                <ul>
                  <li><Link href="/fonti">Fonti dei dati</Link></li>
                  <li><Link href="/privacy">Privacy e sicurezza</Link></li>
                  <li><a href="https://github.com/FeroneAntonio/filo-verde" target="_blank" rel="noopener noreferrer">Codice aperto</a></li>
                </ul>
              </nav>
            </div>
            <div className="footer-bottom"><p className="shell">Progetto non commerciale · Licenza PolyForm Noncommercial 1.0.0 · Beautiful Hack 2026</p></div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
