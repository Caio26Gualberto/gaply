import type { ReactNode } from 'react'

import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'

type AppTooltipProps = {
  label: ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  children: ReactNode
}

export function AppTooltip({ label, side = 'top', children }: AppTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  )
}
