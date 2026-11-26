import { Loader2 } from 'lucide-react'
import type { ComponentProps } from 'react'

import { cn } from '../../lib/utils'
import { Button } from '../ui/button'

export type AppButtonIntent = 'primary' | 'secondary' | 'danger' | 'neutral' | 'ghost'

type ButtonVariant = ComponentProps<typeof Button>['variant']

const intentVariant: Record<AppButtonIntent, ButtonVariant> = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
  neutral: 'outline',
  ghost: 'ghost',
}

export type AppButtonProps = ComponentProps<'button'> & {
  intent?: AppButtonIntent
  size?: 'sm' | 'default' | 'lg'
  loading?: boolean
  fullWidth?: boolean
}

export function AppButton({
  intent = 'primary',
  size = 'default',
  type = 'button',
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  ...props
}: AppButtonProps) {
  return (
    <Button
      type={type}
      variant={intentVariant[intent]}
      size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(fullWidth && 'w-full', className)}
      {...props}
    >
      {loading && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  )
}
