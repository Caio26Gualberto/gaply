import { useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/utils'

type AppGameImageProps = {
  src: string | null
  fallback?: ReactNode
  zoom?: boolean
  className?: string
}

export function AppGameImage({ src, fallback = null, zoom = false, className }: AppGameImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const usable = src !== null && src !== failedSrc

  return (
    <span aria-hidden="true" className={cn('relative grid shrink-0 place-items-center overflow-hidden bg-accent', className)}>
      {usable ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailedSrc(src)}
          className={cn('size-full object-cover', zoom && 'scale-[1.12]')}
        />
      ) : (
        fallback
      )}
    </span>
  )
}
