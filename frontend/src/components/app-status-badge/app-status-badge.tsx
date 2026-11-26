import type { LucideIcon } from 'lucide-react'

import { cn } from '../../lib/utils'
import { Badge } from '../ui/badge'

export type AppStatusTone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'

const toneClassName: Record<AppStatusTone, string> = {
  success: 'bg-success/15 text-success',
  danger: 'bg-destructive/15 text-destructive',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info/15 text-info',
  neutral: 'bg-muted text-muted-foreground',
}

type AppStatusBadgeProps = {
  label: string
  tone?: AppStatusTone
  icon?: LucideIcon
}

export function AppStatusBadge({ label, tone = 'neutral', icon: IconComponent }: AppStatusBadgeProps) {
  return (
    <Badge variant="ghost" className={cn('rounded-sm uppercase', toneClassName[tone])}>
      {IconComponent && <IconComponent />}
      {label}
    </Badge>
  )
}
