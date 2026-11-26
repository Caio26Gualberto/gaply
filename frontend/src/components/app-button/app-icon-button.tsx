import { Loader2 } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '../../lib/utils'
import { Button } from '../ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip'
import type { AppButtonIntent } from './app-button'

type ButtonVariant = ComponentProps<typeof Button>['variant']

const intentVariant: Record<AppButtonIntent, ButtonVariant> = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'ghost',
  neutral: 'outline',
  ghost: 'ghost',
}

const intentClassName: Record<AppButtonIntent, string> = {
  primary: '',
  secondary: '',
  danger: 'text-destructive hover:bg-destructive/10 hover:text-destructive',
  neutral: '',
  ghost: 'text-muted-foreground',
}

export type AppIconButtonProps = ComponentProps<'button'> & {
  intent?: AppButtonIntent
  label: string
  loading?: boolean
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left'
  children: ReactNode
}

export function AppIconButton({
  intent = 'ghost',
  label,
  type = 'button',
  loading = false,
  tooltipSide = 'top',
  disabled,
  className,
  children,
  ...props
}: AppIconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type={type}
          variant={intentVariant[intent]}
          size="icon-sm"
          aria-label={label}
          disabled={disabled || loading}
          className={cn(intentClassName[intent], className)}
          {...props}
        >
          {loading ? <Loader2 className="animate-spin" /> : children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={tooltipSide}>{label}</TooltipContent>
    </Tooltip>
  )
}
