import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'
import { durationMinutes, formatDateTime, levelStripeClass, levelTextClass } from '../server-status'
import type { ServerIncidentDto } from '../services/status-service'

export function IncidentCard({ incident }: { incident: ServerIncidentDto }) {
  const { t } = useTranslation('status')
  const info = incident.level === 'info'
  const minutes = incident.resolvedAt ? durationMinutes(incident.startedAt, incident.resolvedAt) : null

  return (
    <article className={cn('flex flex-col gap-2.5 border border-l-[3px] bg-card px-4 py-3.5', levelStripeClass[incident.level])}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className={cn('font-sans text-[15px]', info ? 'font-medium text-muted-foreground' : 'font-semibold')}>
          {incident.title || t('untitled')}
        </h3>
        <span className="text-xs text-subtle-foreground">
          <span className={cn('font-semibold', levelTextClass[incident.level])}>{t(`level.${incident.level}`)}</span>
          {' · '}
          {incident.resolvedAt
            ? t('resolvedAfter', { when: formatDateTime(incident.resolvedAt), duration: durationLabel(t, minutes ?? 0) })
            : t('since', { when: formatDateTime(incident.startedAt) })}
        </span>
      </div>

      {incident.updates.length > 0 &&
        (info ? (
          <p className="text-[13px] leading-relaxed text-muted-foreground">{incident.updates[0].text}</p>
        ) : (
          <ol className="flex flex-col gap-2 border-l pl-3">
            {incident.updates.map((update) => (
              <li key={update.at + update.text} className="text-[13px] leading-relaxed text-muted-foreground">
                <time dateTime={update.at} className="block text-[11.5px] text-subtle-foreground">
                  {formatDateTime(update.at)}
                </time>
                {update.text}
              </li>
            ))}
          </ol>
        ))}

      {incident.platforms.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t('platforms')}>
          {incident.platforms.map((platform) => (
            <li key={platform} className="border px-1.5 text-[11px] text-subtle-foreground">
              {t(`platform.${platform}`, { defaultValue: platform })}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

function durationLabel(t: TFunction<'status'>, minutes: number) {
  if (minutes < 60) return t('duration.minutes', { count: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return t('duration.hours', { count: hours, minutes: minutes % 60 })
  return t('duration.days', { count: Math.round(hours / 24) })
}
