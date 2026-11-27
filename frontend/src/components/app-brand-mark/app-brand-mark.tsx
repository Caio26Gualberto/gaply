import { useId } from 'react'

import { cn } from '../../lib/utils'

const markPath = 'M24 15H76L90 29L70 40L62 32H31V68H63V58H48V44H83V75L72 86H24L10 72V29Z'
const notchPath = 'M69 16L89 16L74 31L54 31Z'

export function AppBrandMark({ className }: { className?: string }) {
  const maskId = `brand-notch-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={cn('shrink-0 text-primary', className)}>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
        <rect width="100" height="100" fill="white" />
        <path d={notchPath} fill="black" />
      </mask>
      <path d={markPath} fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  )
}
