/**
 * Il marchio di Filo Verde: un filo che entra da fuori e percorre il perimetro di una croce.
 * La croce non è piena: è il percorso che la disegna. Si traccia una volta all'apertura.
 */
export function Logo({ size = 28, className = "logo" }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path
        className="logo-thread"
        pathLength={1}
        d="M1.5 30.5 C 5 29, 8.5 27, 11 24.5 L11 21 L4 21 Q3 21 3 20 L3 12 Q3 11 4 11 L11 11 L11 4 Q11 3 12 3 L20 3 Q21 3 21 4 L21 11 L28 11 Q29 11 29 12 L29 20 Q29 21 28 21 L21 21 L21 28 Q21 29 20 29 L12 29 Q11 29 11 28 L11 24.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
