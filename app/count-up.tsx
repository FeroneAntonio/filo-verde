"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Numero che conta fino al valore quando entra nello schermo.
 * Il valore vero è sempre nel testo per i lettori di schermo; con «riduci movimento» non si anima.
 */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(value)
  const node = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = node.current
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    setShown(0)
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / 1200)
        setShown(Math.round(value * (1 - (1 - progress) ** 3)))
        if (progress < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }, { threshold: .4 })
    observer.observe(element)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value])

  return (
    <span ref={node}>
      <span aria-hidden="true">{shown.toLocaleString("it-IT")}{suffix}</span>
      <span className="visually-hidden">{value.toLocaleString("it-IT")}{suffix}</span>
    </span>
  )
}
