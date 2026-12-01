/**
 * Il marchio di Filo Verde: solo il filo che disegna il perimetro di una croce.
 * «white» sulle superfici verdi o scure, «gradient» (verde farmacia sfumato) sugli sfondi chiari.
 */
export const crossPath = "M12 4.5 Q12 3 13.5 3 L18.5 3 Q20 3 20 4.5 L20 12 L27.5 12 Q29 12 29 13.5 L29 18.5 Q29 20 27.5 20 L20 20 L20 27.5 Q20 29 18.5 29 L13.5 29 Q12 29 12 27.5 L12 20 L4.5 20 Q3 20 3 18.5 L3 13.5 Q3 12 4.5 12 L12 12 Z"

export function Logo({ size = 36, tone = "gradient" }: { size?: number; tone?: "white" | "gradient" }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {tone === "gradient" && (
        <defs>
          <linearGradient id="filo-verde-gradiente" x1="3" y1="29" x2="29" y2="3" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#005f3c" />
            <stop offset=".55" stopColor="#00a86b" />
            <stop offset="1" stopColor="#7ee2b8" />
          </linearGradient>
        </defs>
      )}
      <path d={crossPath} fill="none" stroke={tone === "white" ? "#fff" : "url(#filo-verde-gradiente)"}
        strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
