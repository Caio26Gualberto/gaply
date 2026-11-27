import { useEffect, useRef } from 'react'

const cellSize = 48
const walkerCount = 14
const speed = 1.3
const trailCells = 3
const turnChance = 0.5
const stepsPerMs = 0.0024
const minLifeMs = 6000
const extraLifeMs = 6000
const fadeInMs = 500
const fadeOutMs = 700

const directions: [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

type Walker = {
  path: [number, number][]
  direction: number
  progress: number
  age: number
  life: number
  dying: number
}

export function GridWalkers() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let width = 0
    let height = 0
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = window.devicePixelRatio || 1
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    const walkers: Walker[] = []
    const spawn = () => {
      const columns = Math.floor(width / cellSize)
      const rows = Math.floor(height / cellSize)
      walkers.push({
        path: [[Math.floor(Math.random() * (columns + 1)) * cellSize, Math.floor(Math.random() * (rows + 1)) * cellSize]],
        direction: Math.floor(Math.random() * 4),
        progress: 0,
        age: 0,
        life: minLifeMs + Math.random() * extraLifeMs,
        dying: 0,
      })
    }

    let visible = true
    let frame = 0
    let last = performance.now()

    const draw = (now: number) => {
      const delta = Math.min(50, now - last)
      last = now
      while (walkers.filter((walker) => !walker.dying).length < walkerCount) spawn()

      context.clearRect(0, 0, width, height)
      const color = getComputedStyle(canvas).getPropertyValue('--grid-glow').trim()
      context.strokeStyle = color
      context.fillStyle = color
      context.lineWidth = 1.5
      context.lineCap = 'square'

      for (let index = walkers.length - 1; index >= 0; index--) {
        const walker = walkers[index]
        walker.age += delta
        if (walker.age > walker.life && !walker.dying) walker.dying = 1
        if (walker.dying) walker.dying += delta
        const alpha = Math.min(1, walker.age / fadeInMs) * (walker.dying ? Math.max(0, 1 - walker.dying / fadeOutMs) : 1)
        if (alpha <= 0) {
          walkers.splice(index, 1)
          continue
        }

        walker.progress += stepsPerMs * delta * speed
        while (walker.progress >= 1) {
          walker.progress -= 1
          const [headX, headY] = walker.path[walker.path.length - 1]
          const [dx, dy] = directions[walker.direction]
          let nextX = headX + dx * cellSize
          let nextY = headY + dy * cellSize
          if (nextX < 0 || nextY < 0 || nextX > width || nextY > height) {
            walker.direction = (walker.direction + 2) % 4
            nextX = headX - dx * cellSize
            nextY = headY - dy * cellSize
          }
          walker.path.push([nextX, nextY])
          if (walker.path.length > trailCells + 2) walker.path.shift()
          if (Math.random() < turnChance) walker.direction = (walker.direction + (Math.random() < 0.5 ? 1 : 3)) % 4
        }

        const [headX, headY] = walker.path[walker.path.length - 1]
        const [dx, dy] = directions[walker.direction]
        const tip: [number, number] = [headX + dx * cellSize * walker.progress, headY + dy * cellSize * walker.progress]
        const points = [...walker.path, tip]
        const segments = points.length - 1

        for (let point = 1; point < points.length; point++) {
          const position = (point - 1 + (point === 1 ? walker.progress : 0)) / segments
          context.globalAlpha = Math.max(0, position) * 0.85 * alpha
          context.beginPath()
          context.moveTo(points[point - 1][0] + 0.5, points[point - 1][1] + 0.5)
          context.lineTo(points[point][0] + 0.5, points[point][1] + 0.5)
          context.stroke()
        }

        context.globalAlpha = alpha
        context.beginPath()
        context.arc(tip[0] + 0.5, tip[1] + 0.5, 2.2, 0, Math.PI * 2)
        context.fill()
        context.globalAlpha = alpha * 0.25
        context.beginPath()
        context.arc(tip[0] + 0.5, tip[1] + 0.5, 6, 0, Math.PI * 2)
        context.fill()
      }

      context.globalAlpha = 1
      if (visible) frame = window.requestAnimationFrame(draw)
    }

    const intersection = new IntersectionObserver(([entry]) => {
      const nowVisible = entry.isIntersecting
      if (nowVisible && !visible) {
        last = performance.now()
        frame = window.requestAnimationFrame(draw)
      }
      if (!nowVisible) window.cancelAnimationFrame(frame)
      visible = nowVisible
    })
    intersection.observe(canvas)
    frame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
}
