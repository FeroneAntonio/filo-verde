import { crossPath } from "./logo"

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
