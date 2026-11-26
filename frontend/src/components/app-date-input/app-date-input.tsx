import { enUS, ptBR } from 'date-fns/locale'
import type { Locale } from 'date-fns'
import { CalendarDays, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '../../lib/utils'
import { Calendar } from '../ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'

const calendarLocales: Record<string, Locale> = {
  'pt-BR': ptBR,
  'en-US': enUS,
}

type AppDateInputProps = {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  clearable?: boolean
  disabled?: boolean
  minDate?: string
  maxDate?: string
  className?: string
}

function parseIsoDate(value: string | undefined): Date | undefined {
  if (!value) return undefined
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function AppDateInput({
  value,
  onChange,
  label,
  placeholder,
  clearable = true,
  disabled,
  minDate,
  maxDate,
  className,
}: AppDateInputProps) {
  const { t, i18n } = useTranslation()
  const [opened, setOpened] = useState(false)

  const selected = parseIsoDate(value)
  const before = parseIsoDate(minDate)
  const after = parseIsoDate(maxDate)
  const disabledDays = [...(before ? [{ before }] : []), ...(after ? [{ after }] : [])]

  return (
    <div className={cn('grid gap-1.5', className)}>
      {label && <span className="text-sm font-medium">{label}</span>}
      <div className="relative">
        <Popover open={opened} onOpenChange={setOpened}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              aria-label={label ?? placeholder ?? t('dateInput.placeholder')}
              className={cn(
                'flex h-9 w-full items-center gap-2 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none',
                'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                'disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30',
                clearable && selected && 'pr-8',
              )}
            >
              <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
              <span className={cn('truncate', !selected && 'text-muted-foreground')}>
                {selected
                  ? selected.toLocaleDateString(i18n.language, { dateStyle: 'short' })
                  : (placeholder ?? t('dateInput.placeholder'))}
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              locale={calendarLocales[i18n.language] ?? ptBR}
              selected={selected}
              defaultMonth={selected}
              disabled={disabledDays}
              onSelect={(date) => {
                onChange(date ? toIsoDate(date) : '')
                setOpened(false)
              }}
            />
          </PopoverContent>
        </Popover>

        {clearable && selected && !disabled && (
          <button
            type="button"
            aria-label={t('dateInput.clear')}
            onClick={() => onChange('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}
