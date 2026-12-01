export function Logo({ width = 186, tone = "white" }: { width?: number; tone?: "white" | "color" }) {
  return (
    <img className="logo" src={`/brand/logo-${tone}.svg`} alt="Filo Verde"
      width={width} height={Math.round(width * 66.98 / 386.46)} />
  )
}
