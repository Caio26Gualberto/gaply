import { Loader2 } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppButton } from '../../../components/app-button'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatDuration } from '../lol-format'
import type { Region } from '../../../components/app-riot-id-search'
import { getMatchTimeline } from '../services/jogador-service'
import { GoldChart } from './gold-chart'

type TimelinePanelProps = {
  region: Region
  matchId: string
}

export function TimelinePanel({ region, matchId }: TimelinePanelProps) {
  const { t } = useTranslation(['jogador', 'common'])
  const loader = useCallback(() => getMatchTimeline(region, matchId), [region, matchId])
  const { data, loading, failed, reload } = useLoaded(loader)

  if (loading) {
    return (
      <div className="grid min-h-60 place-items-center text-muted-foreground" aria-busy="true">
        <Loader2 className="size-6 animate-spin" aria-label={t('common:table.loading')} />
      </div>
    )
  }

  if (failed || !data) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        {t('jogador:timeline.failed')}
        <AppButton intent="neutral" size="sm" onClick={reload}>
          {t('common:actions.retry')}
        </AppButton>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-4">
      <section className="flex min-w-0 flex-[2_1_560px] flex-col gap-2.5 border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {t('jogador:timeline.goldTitle')}
          </h3>
          <span className="text-xs text-muted-foreground">{t('jogador:timeline.goldHint')}</span>
        </div>
        <GoldChart values={data.goldDiffByMinute} />
      </section>

      <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5 border bg-card p-4">
        <h3 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          {t('jogador:timeline.eventsTitle')}
        </h3>
        <ol className="flex flex-col gap-2.5">
          {data.events.map((event, index) => (
            <li key={index} className="flex items-center gap-3 text-[13px]">
              <span className="w-11 text-muted-foreground tabular-nums">{formatDuration(event.atSeconds)}</span>
              <span
                aria-hidden="true"
                className={cn('size-2 shrink-0', event.teamId === 100 ? 'bg-team-blue' : 'bg-team-red')}
              />
              <span>
                {t(`jogador:timeline.event.${event.type}`, {
                  team: event.teamId === 100 ? t('jogador:team.blue') : t('jogador:team.red'),
                })}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
