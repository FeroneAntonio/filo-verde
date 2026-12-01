const crossPath = "M12 4.5 Q12 3 13.5 3 L18.5 3 Q20 3 20 4.5 L20 12 L27.5 12 Q29 12 29 13.5 L29 18.5 Q29 20 27.5 20 L20 20 L20 27.5 Q20 29 18.5 29 L13.5 29 Q12 29 12 27.5 L12 20 L4.5 20 Q3 20 3 18.5 L3 13.5 Q3 12 4.5 12 L12 12 Z"

export function FiloProgress({ points, max }: { points: number; max: number }) {
  return (
    <div className="game-thread" role="progressbar" aria-valuemin={0} aria-valuemax={max}
      aria-valuenow={points} aria-label="Il filo" aria-valuetext={`${points} punti su ${max}`}>
      <svg width="40" height="40" viewBox="0 0 32 32" fill="none" strokeWidth="2.6"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={crossPath} stroke="var(--line)" />
        <path className="game-thread-fill" d={crossPath} stroke="var(--primary)"
          pathLength="1" strokeDasharray="1" strokeDashoffset={1 - points / max} />
      </svg>
      <strong>{points} punti su {max}</strong>
    </div>
  )
}
