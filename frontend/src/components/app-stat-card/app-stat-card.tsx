import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/utils'

type AppStatCardProps = {
  label: string
  value: ReactNode
  hint?: string
  icon?: LucideIcon
  trend?: { value: string; direction: 'up' | 'down' }
  highlight?: boolean
}

export function AppStatCard({ label, value, hint, icon: StatIcon, trend, highlight }: AppStatCardProps) {
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : ArrowUpRight
  const trendClassName = trend?.direction === 'down' ? 'text-destructive' : 'text-success'

  return (
    <div
      className={cn(
        'rounded-xl p-6',
        highlight ? 'bg-brand-gradient text-on-brand' : 'border bg-card text-card-foreground',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'text-sm font-semibold tracking-wide uppercase',
            !highlight && 'text-muted-foreground',
          )}
        >
          {label}
        </span>
        {StatIcon && (
          <span
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-md',
              !highlight && 'bg-secondary text-secondary-foreground',
            )}
          >
            <StatIcon className="size-[18px]" />
          </span>
        )}
      </div>

      <div className="mt-3 text-3xl leading-none font-extrabold">{value}</div>

      <div className="mt-1.5 flex items-center gap-2">
        {trend && (
          <span className={cn('flex items-center gap-0.5', !highlight && trendClassName)}>
            <TrendIcon className="size-[15px]" />
            <span className="text-xs font-semibold">{trend.value}</span>
          </span>
        )}
        {hint && (
          <span className={cn('text-xs', highlight ? 'opacity-85' : 'text-muted-foreground')}>{hint}</span>
        )}
      </div>
    </div>
  )
}
