import type { TFunction } from 'i18next'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { Region } from '../../../components/app-riot-id-search'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatShortDate, rankLabel, rankValue, tierTextClass } from '../lol-format'
import { getRankHistory } from '../services/jogador-service'
import type { RankSnapshotDto, RankedQueue } from '../services/jogador-service'
import { RankHistorySkeleton, panelTitleClass } from './panel-skeleton'
import { RankChart } from './rank-chart'

type Period = 'month' | 'all'

const queues: RankedQueue[] = ['RANKED_SOLO_5x5', 'RANKED_FLEX_SR']
const periods: Period[] = ['month', 'all']
const monthMs = 30 * 86_400_000

export function RankHistoryPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getRankHistory(region, puuid), [region, puuid])
  const { data: history } = useLoaded(loader)
  const [picked, setPicked] = useState<RankedQueue | null>(null)
  const [period, setPeriod] = useState<Period>('month')
  const [now] = useState(() => Date.now())

  if (!history) return <RankHistorySkeleton />

  const queue = picked ?? (history.some((s) => s.queue === 'RANKED_SOLO_5x5') || !history.length ? 'RANKED_SOLO_5x5' : 'RANKED_FLEX_SR')
  const ofQueue = history.filter((snapshot) => snapshot.queue === queue)
  const from = period === 'month' ? now - monthMs : Math.min(now - 86_400_000, ...ofQueue.map((s) => new Date(s.capturedAt).getTime()))
  const inPeriod = ofQueue.filter((snapshot) => new Date(snapshot.capturedAt).getTime() >= from)

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_240px]">
      <section className="flex min-w-0 flex-col gap-3 border bg-card px-4.5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={panelTitleClass}>{t('elo.title')}</h2>
          <div className="flex flex-wrap gap-2">
            <Segmented
              label={t('elo.queueLabel')}
              options={queues}
              value={queue}
              onChange={setPicked}
              render={(value) => t(`rankedQueue.${value}`)}
            />
            <Segmented
              label={t('elo.periodLabel')}
              options={periods}
              value={period}
              onChange={setPeriod}
              render={(value) => t(`elo.period.${value}`)}
            />
          </div>
        </div>
        {inPeriod.length >= 2 ? (
          <RankChart key={`${queue}-${period}`} snapshots={inPeriod} from={from} to={now} />
        ) : (
          <p className="grid min-h-40 place-items-center px-4 text-center text-sm text-muted-foreground">
            {emptyText(t, ofQueue, inPeriod)}
          </p>
        )}
      </section>
      <Facts snapshots={inPeriod} />
    </div>
  )
}

function emptyText(t: TFunction, ofQueue: RankSnapshotDto[], inPeriod: RankSnapshotDto[]) {
  if (ofQueue.length === 0) return t('elo.empty')
  if (ofQueue.length === 1) return t('elo.single', { date: formatShortDate(ofQueue[0].capturedAt) })
  if (inPeriod.length === 0) return t('elo.quietPeriod')
  return t('elo.single', { date: formatShortDate(inPeriod[0].capturedAt) })
}

function Facts({ snapshots }: { snapshots: RankSnapshotDto[] }) {
  const { t } = useTranslation('jogador')
  if (snapshots.length === 0) return null

  const value = (snapshot: RankSnapshotDto) => rankValue(snapshot.tier, snapshot.division, snapshot.leaguePoints)
  const first = snapshots[0]
  const last = snapshots[snapshots.length - 1]
  const peak = snapshots.reduce((best, snapshot) => (value(snapshot) > value(best) ? snapshot : best), first)
  const change = value(last) - value(first)
  const wins = last.wins - first.wins
  const losses = last.losses - first.losses
  const games = wins + losses

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
      <Fact title={t('elo.peak')}>
        <strong className={cn('font-display text-xl', tierTextClass[peak.tier])}>
          {rankLabel(t, peak.tier, peak.division)} {peak.leaguePoints}
        </strong>
        <span className="text-xs text-muted-foreground">{formatShortDate(peak.capturedAt)}</span>
      </Fact>
      <Fact title={t('elo.change')}>
        <strong className={cn('font-display text-xl', change >= 0 ? 'text-win' : 'text-loss')}>
          {change >= 0 ? '▲' : '▼'} {t('lp', { value: Math.abs(change) })}
        </strong>
        <span className="text-xs text-muted-foreground">
          {t('elo.since', { date: formatShortDate(first.capturedAt) })}
        </span>
      </Fact>
      {games > 0 && wins >= 0 && losses >= 0 && (
        <Fact title={t('elo.games')}>
          <strong className="font-display text-xl">{games}</strong>
          <span className="text-xs text-muted-foreground">{t('winsLosses', { wins, losses })}</span>
        </Fact>
      )}
    </div>
  )
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-0.5 border bg-card px-4.5 py-3.5">
      <h3 className={panelTitleClass}>{title}</h3>
      {children}
    </section>
  )
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  render,
}: {
  label: string
  options: T[]
  value: T
  onChange: (value: T) => void
  render: (value: T) => string
}) {
  return (
    <div role="group" aria-label={label} className="flex border border-input">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            'min-h-8 px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
            option === value ? 'bg-secondary text-primary' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {render(option)}
        </button>
      ))}
    </div>
  )
}
