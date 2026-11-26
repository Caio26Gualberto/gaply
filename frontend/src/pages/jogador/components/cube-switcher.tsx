import { useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '../../../lib/utils'

type CubeSwitcherProps<K extends string> = {
  activeKey: K
  render: (key: K) => ReactNode
  className?: string
}

type Faces<K> = {
  current: K
  previous: K | null
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function CubeSwitcher<K extends string>({ activeKey, render, className }: CubeSwitcherProps<K>) {
  const [faces, setFaces] = useState<Faces<K>>({ current: activeKey, previous: null })

  if (faces.current !== activeKey) {
    setFaces({ current: activeKey, previous: prefersReducedMotion() ? null : faces.current })
  }

  const keys = faces.previous ? [faces.previous, faces.current] : [faces.current]

  return (
    <div className={cn('relative cube-scene overflow-hidden', className)}>
      {keys.map((key) => {
        const leaving = key === faces.previous
        const entering = !leaving && faces.previous !== null
        return (
          <div
            key={key}
            aria-hidden={leaving || undefined}
            className={cn(leaving && 'cube-face-out', entering && 'cube-face-in')}
            onAnimationEnd={(event) => {
              if (leaving && event.target === event.currentTarget) {
                setFaces((state) => (state.previous === key ? { ...state, previous: null } : state))
              }
            }}
          >
            {render(key)}
          </div>
        )
      })}
    </div>
  )
}
