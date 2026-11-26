import { cn } from '../../lib/utils'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'

const CLEAR_VALUE = '__all__'

export type AppSelectOption = {
  value: string
  label: string
}

type AppSelectProps = {
  value: string | null
  onChange: (value: string | null) => void
  options: AppSelectOption[]
  placeholder?: string
  ariaLabel?: string
  clearLabel?: string
  size?: 'sm' | 'default'
  disabled?: boolean
  className?: string
}

export function AppSelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  clearLabel,
  size = 'default',
  disabled,
  className,
}: AppSelectProps) {
  return (
    <Select
      value={value ?? (clearLabel ? CLEAR_VALUE : '')}
      onValueChange={(next) => onChange(next === CLEAR_VALUE ? null : next)}
      disabled={disabled}
    >
      <SelectTrigger size={size} aria-label={ariaLabel ?? placeholder} className={cn('w-full', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {clearLabel && <SelectItem value={CLEAR_VALUE}>{clearLabel}</SelectItem>}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
