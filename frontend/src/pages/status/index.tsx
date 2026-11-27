import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { AppButton } from '../../components/app-button'
import { defaultRegion, isRegion, regions } from '../../components/app-riot-id-search'
import type { Region } from '../../components/app-riot-id-search'
import { serverStatusPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import { useLoaded } from '../jogador/hooks/use-loaded'
import { formatPercent, formatRelative } from '../jogador/lol-format'
import { IncidentCard } from './components/incident-card'
import { StatusBars } from './components/status-bars'
import { formatLongDay, stateDotClass, stateTextClass } from './server-status'
import { getServerStatus } from './services/status-service'
import type { ServerIncidentDto, ServerStatusOverviewDto } from './services/status-service'

export function StatusPage() {
  const { t, i18n } = useTranslation(['status', 'common'])
  const params = useParams<{ region: string }>()
  const region: Region = isRegion(params.region) ? params.region : defaultRegion
  const loader = useCallback(() => getServerStatus(i18n.language), [i18n.language])
  const { data, failed, reload } = useLoaded(loader)

  return (
    <>
      <section className="relative border-b">
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
        <div className="relative mx-auto flex max-w-[1080px] flex-col gap-2 px-4 pt-10 pb-8 sm:px-6">
          <span className="font-display text-[13px] font-semibold tracking-[0.2em] text-primary uppercase">{t('kicker')}</span>
          <h1 className="text-[32px] leading-tight sm:text-[40px]">{t('title')}</h1>
          <p className="max-w-[620px] text-muted-foreground">{t('subtitle')}</p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 py-8 sm:px-6">
        {failed ? (
          <div className="flex flex-col items-start gap-3 border bg-card px-5 py-4">
            <p className="text-muted-foreground">{t('loadError')}</p>
            <AppButton intent="secondary" onClick={reload}>
              {t('common:actions.retry')}
            </AppButton>
          </div>
        ) : data ? (
          <StatusContent data={data} region={region} />
        ) : (
          <StatusSkeleton />
        )}
      </div>
    </>
  )
}

function StatusContent({ data, region }: { data: ServerStatusOverviewDto; region: Region }) {
  const { t } = useTranslation(['status', 'common'])
  const server = data.servers.find((item) => item.region === region)
  const ownActive = data.active.filter((incident) => incident.region === region)
  const alerts = ownActive.filter((incident) => incident.level !== 'info')
  const notices = ownActive.filter((incident) => incident.level === 'info')
  const resolved = data.resolved.filter((incident) => incident.region === region)
  const tracked = server?.days.filter((day) => day !== 'none') ?? []
  const alertDays = tracked.filter((day) => day !== 'ok').length
  const state = server?.state ?? 'unknown'

  return (
    <>
      <nav aria-label={t('servers')} className="flex flex-wrap gap-1.5">
        {regions.map((code) => {
          const item = data.servers.find((entry) => entry.region === code)
          const selected = code === region
          return (
            <Link
              key={code}
              to={serverStatusPath(code)}
              aria-current={selected ? 'page' : undefined}
              title={`${t(`common:regions.${code}.name`)} · ${t(`state.${item?.state ?? 'unknown'}`)}`}
              className={cn(
                'inline-flex items-center gap-1.5 border bg-card px-2.5 py-1.5 font-display text-[13px] font-semibold text-foreground outline-none hover:border-input focus-visible:border-primary',
                selected && 'border-primary text-primary',
              )}
            >
              <span aria-hidden="true" className={cn('size-2', stateDotClass[item?.state ?? 'unknown'])} />
              {t(`common:regions.${code}.short`)}
            </Link>
          )
        })}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {t(`common:regions.${region}.name`)}
          </span>
          <h2 className="text-[34px] leading-none">{t(`common:regions.${region}.short`)}</h2>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className={cn('inline-flex items-center gap-1.5 text-sm font-semibold', stateTextClass[state])}>
            <span aria-hidden="true" className={cn('size-2.5', stateDotClass[state])} />
            {t(`state.${state}`)}
          </span>
          {server?.checkedAt && (
            <span className="text-xs text-subtle-foreground">{t('checkedAt', { when: formatRelative(server.checkedAt) })}</span>
          )}
        </div>
      </div>

      {server && <StatusBars days={server.days} className="h-10 sm:h-13" />}
      {server?.trackedSince && server.days.includes('none') && (
        <p className="-mt-3 text-xs text-subtle-foreground">{t('trackedSince', { when: formatLongDay(server.trackedSince) })}</p>
      )}
      {!server?.trackedSince && <p className="-mt-3 text-xs text-subtle-foreground">{t('notTrackedYet')}</p>}

      <div className="grid grid-cols-3 gap-2">
        <Stat value={tracked.length ? formatPercent((tracked.length - alertDays) / tracked.length) : '—'} label={t('stats.clearDays')} />
        <Stat value={tracked.length ? String(alertDays) : '—'} label={t('stats.alertDays', { count: alertDays })} />
        <Stat value={server?.trackedSince ? String(alerts.length) : '—'} label={t('stats.activeAlerts', { count: alerts.length })} />
      </div>

      {server?.trackedSince ? (
        <Feed alerts={alerts} resolved={resolved} />
      ) : (
        <p className="border border-l-[3px] border-l-input bg-card px-4 py-3.5 text-muted-foreground">{t('noHistory')}</p>
      )}

      {notices.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">{t('notices')}</h2>
          {notices.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </section>
      )}
    </>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 border bg-card px-3 py-2.5">
      <span className="font-display text-xl font-bold tabular-nums sm:text-2xl">{value}</span>
      <span className="text-xs text-subtle-foreground">{label}</span>
    </div>
  )
}

function Feed({ alerts, resolved }: { alerts: ServerIncidentDto[]; resolved: ServerIncidentDto[] }) {
  const { t } = useTranslation('status')
  const groups = new Map<string, ServerIncidentDto[]>()
  for (const incident of resolved) {
    const day = formatLongDay(incident.resolvedAt ?? incident.startedAt)
    groups.set(day, [...(groups.get(day) ?? []), incident])
  }

  if (alerts.length === 0 && groups.size === 0)
    return <p className="border border-l-[3px] border-l-success bg-card px-4 py-3.5 font-semibold text-success">{t('noIncidents')}</p>

  return (
    <section className="flex flex-col gap-2" aria-label={t('incidents')}>
      {alerts.length > 0 && (
        <>
          <h2 className="pt-1 font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">{t('now')}</h2>
          {alerts.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </>
      )}
      {[...groups].map(([day, incidents]) => (
        <div key={day} className="flex flex-col gap-2">
          <h2 className="pt-3 font-display text-xs font-semibold tracking-[0.16em] text-subtle-foreground uppercase">{day}</h2>
          {incidents.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </div>
      ))}
    </section>
  )
}

function StatusSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-1.5">
        {regions.map((code) => (
          <span key={code} className="h-8 w-14 animate-pulse bg-accent motion-reduce:animate-none" />
        ))}
      </div>
      <span className="h-12 w-40 animate-pulse bg-accent motion-reduce:animate-none" />
      <span className="h-13 w-full animate-pulse bg-accent motion-reduce:animate-none" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }, (_, index) => (
          <span key={index} className="h-16 animate-pulse bg-accent motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  )
}
