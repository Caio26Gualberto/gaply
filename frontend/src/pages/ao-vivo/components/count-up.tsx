import { useEffect, useRef } from 'react'

const durationMs = 600

type CountUpProps = {
  from: number
  to: number
  delayMs: number
}

export function CountUp({ from, to, delayMs }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.textContent = String(to)
      return
    }

    let frame = 0
    const start = performance.now() + delayMs
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / durationMs))
      const eased = 1 - Math.pow(1 - progress, 3)
      element.textContent = String(Math.round(from + (to - from) * eased))
      if (progress < 1) frame = window.requestAnimationFrame(step)
    }
    element.textContent = String(from)
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [from, to, delayMs])

  return (
    <span ref={ref} className="tabular-nums">
      {to}
    </span>
  )
}
