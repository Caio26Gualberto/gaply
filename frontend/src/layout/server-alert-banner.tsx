import { TriangleAlert, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { AppIconButton } from '../components/app-button'
import type { Region } from '../components/app-riot-id-search'
import { cn } from '../lib/utils'
import { levelBannerClass } from '../pages/status/server-status'
import { getServerAlerts } from '../pages/status/services/status-service'
import type { ServerIncidentDto } from '../pages/status/services/status-service'
import { serverStatusPath } from './site-routes'

const dismissedKey = 'gaply-dismissed-alerts'
const dismissedLimit = 50

function alertKey(alert: ServerIncidentDto) {
  return `${alert.id}:${alert.updates[0]?.at ?? alert.startedAt}`
}

function readDismissed(): string[] {
  try {
    const raw = localStorage.getItem(dismissedKey)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function writeDismissed(keys: string[]) {
  try {
    localStorage.setItem(dismissedKey, JSON.stringify(keys.slice(-dismissedLimit)))
  } catch {
    return
  }
}

export function ServerAlertBanner({ region }: { region: Region }) {
  const { t, i18n } = useTranslation('common')
  const [alerts, setAlerts] = useState<ServerIncidentDto[]>([])
  const [dismissed, setDismissed] = useState(readDismissed)

  useEffect(() => {
    let cancelled = false
    getServerAlerts(region, i18n.language)
      .then((loaded) => {
        if (!cancelled) setAlerts(loaded)
      })
      .catch(() => {
        if (!cancelled) setAlerts([])
      })
    return () => {
      cancelled = true
    }
  }, [region, i18n.language])

  const visible = alerts.filter((alert) => alert.level !== 'info' && !dismissed.includes(alertKey(alert)))
  const [first] = visible
  if (!first || first.level === 'info') return null

  const dismiss = () => {
    const next = [...dismissed, ...visible.map(alertKey)]
    setDismissed(next)
    writeDismissed(next)
  }

  return (
    <div role="status" className={cn('border-b', levelBannerClass[first.level])}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-2 text-[13px] sm:px-6">
        <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
        <p className="min-w-0 flex-1 text-foreground">
          <strong className="font-semibold">
            {t('serverAlert.label', { server: t(`regions.${region}.short`), level: t(`serverAlert.level.${first.level}`) })}
          </strong>{' '}
          {first.title}
          {visible.length > 1 && <span className="text-muted-foreground"> {t('serverAlert.more', { count: visible.length - 1 })}</span>}
        </p>
        <Link to={serverStatusPath(region)} className="shrink-0 font-semibold whitespace-nowrap hover:underline">
          {t('serverAlert.open')}
        </Link>
        <AppIconButton label={t('serverAlert.dismiss')} onClick={dismiss} className="size-7 text-foreground">
          <X className="size-4" />
        </AppIconButton>
      </div>
    </div>
  )
}
