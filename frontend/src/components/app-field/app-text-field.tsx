import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '../../lib/utils'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

export type AppTextFieldProps = ComponentProps<'input'> & {
  label: string
  error?: string
  trailing?: ReactNode
}

export function AppTextField({ label, error, trailing, id, className, ...props }: AppTextFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={fieldId}>{label}</Label>
      <div className="relative">
        <Input
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(trailing && 'pr-10', className)}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
