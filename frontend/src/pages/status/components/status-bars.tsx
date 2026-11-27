import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'
import { dayBarClass, formatDay } from '../server-status'
import type { DayState } from '../services/status-service'

export function StatusBars({ days, className }: { days: DayState[]; className?: string }) {
  const { t } = useTranslation('status')
  const [today] = useState(() => new Date())
  const alerts = days.filter((day) => day !== 'none' && day !== 'ok').length

  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="img"
        aria-label={t('bars.label', { count: days.length, alerts })}
        className={cn('grid gap-[2px]', className)}
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      >
        {days.map((day, index) => {
          const date = new Date(today)
          date.setDate(today.getDate() - (days.length - 1 - index))
          return (
            <span
              key={index}
              title={`${formatDay(date)} · ${t(`day.${day}`)}`}
              className={cn('hover:outline hover:outline-1 hover:outline-foreground', dayBarClass[day])}
            />
          )
        })}
      </div>
      <div className="flex justify-between text-[11.5px] text-subtle-foreground">
        <span>{t('bars.start', { count: days.length })}</span>
        <span>{t('bars.today')}</span>
      </div>
    </div>
  )
}
