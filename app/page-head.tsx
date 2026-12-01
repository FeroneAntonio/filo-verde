import Link from "next/link"
import type { ReactNode } from "react"

type Crumb = { href: string; label: string }

/** Intestazione di pagina comune: briciole, titolo e sommario, sempre nello stesso ordine. */
export function PageHead({ crumbs = [], current, title, lead, children }: {
  crumbs?: Crumb[]
  current: string
  title: ReactNode
  lead?: ReactNode
  children?: ReactNode
}) {
  return (
    <header className="page-head">
      <nav className="breadcrumb" aria-label="Percorso">
        <ol>
          <li><Link href="/">Home</Link></li>
          {crumbs.map((crumb) => <li key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link></li>)}
          <li aria-current="page">{current}</li>
        </ol>
      </nav>
      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </header>
  )
}
