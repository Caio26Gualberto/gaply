import { Loader2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppButton } from '../../../components/app-button'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { usePlayerMatches } from '../hooks/use-player-matches'
import { formatDecimal, formatPercent, positionLabel, queueFilters, queueLabel } from '../lol-format'
import { getRecentSummary } from '../services/jogador-service'
import type { RecentSummaryDto } from '../services/jogador-service'
import { MatchRow } from './match-row'

function SummaryRow({ summary }: { summary: RecentSummaryDto }) {
  const { t } = useTranslation('jogador')
  const games = summary.results.length
  const wins = summary.results.filter(Boolean).length
  const losses = games - wins
  const perGame = (value: number) => formatDecimal(value / Math.max(1, games), 1)
  const totalPositions = summary.positions.reduce((sum, item) => sum + item.games, 0)
  const ratio = summary.deaths === 0 ? null : (summary.kills + summary.assists) / summary.deaths

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <section className="flex flex-col gap-3 border bg-card px-4.5 py-4 sm:col-span-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {t('summary.title', { count: games })}
          </h2>
          <span className="text-[13px]">
            <strong className="text-win">{t('summary.wins', { count: wins })}</strong>{' '}
            <strong className="text-loss">{t('summary.losses', { count: losses })}</strong> ·{' '}
            {formatPercent(wins / Math.max(1, games))}
          </span>
        </div>
        <div
          role="img"
          aria-label={t('summary.streakLabel', { wins, losses })}
          className="grid gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${games}, minmax(0, 1fr))` }}
        >
          {summary.results.map((win, index) => (
            <span key={index} className={cn('h-7', win ? 'bg-win' : 'bg-loss')} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-1 border bg-card px-4.5 py-4">
        <h2 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          {t('summary.kda')}
        </h2>
        <span className="font-display text-[28px] font-bold">
          {ratio === null ? t('kda.perfect') : formatDecimal(ratio)}
        </span>
        <span className="text-[13px] text-muted-foreground">
          {perGame(summary.kills)} / {perGame(summary.deaths)} / {perGame(summary.assists)}
        </span>
      </section>

      <section className="flex flex-col gap-2 border bg-card px-4.5 py-4">
        <h2 className="font-display text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          {t('summary.positions')}
        </h2>
        {summary.positions.map((item) => {
          const share = item.games / Math.max(1, totalPositions)
          return (
            <div key={item.position} className="flex items-center gap-2 text-xs">
              <span className="w-16 text-muted-foreground">{positionLabel(t, item.position)}</span>
              <span aria-hidden="true" className="h-1.5 flex-1 bg-accent">
                <span className="block h-1.5 bg-primary" style={{ width: `${Math.round(share * 100)}%` }} />
              </span>
              <span className="w-9 text-right">{formatPercent(share)}</span>
            </div>
          )
        })}
      </section>
    </div>
  )
}

type MatchesTabProps = {
  puuid: string
}

export function MatchesTab({ puuid }: MatchesTabProps) {
  const { t } = useTranslation('jogador')
  const summaryLoader = useCallback(() => getRecentSummary(puuid), [puuid])
  const { data: summary } = useLoaded(summaryLoader)
  const { items, hasMore, loading, loadingMore, queueId, changeQueue, loadMore } = usePlayerMatches(puuid)
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-4">
      {summary && <SummaryRow summary={summary} />}

      <div role="group" aria-label={t('filter.label')} className="flex flex-wrap gap-2">
        {queueFilters.map((queue) => {
          const selected = queue === queueId
          return (
            <button
              key={queue ?? 'all'}
              type="button"
              aria-pressed={selected}
              onClick={() => changeQueue(queue)}
              className={cn(
                'min-h-9 border px-3.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
                selected
                  ? 'border-primary bg-secondary text-primary'
                  : 'border-input text-muted-foreground hover:text-foreground',
              )}
            >
              {queue === null ? t('filter.all') : queueLabel(t, queue)}
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-1.5" aria-busy={loading}>
        {items.map((match) => {
          const self = match.participants.find((participant) => participant.puuid === puuid)
          if (!self) return null
          return (
            <MatchRow
              key={match.matchId}
              match={match}
              self={self}
              expanded={expanded === match.matchId}
              onToggle={() => setExpanded((current) => (current === match.matchId ? null : match.matchId))}
            />
          )
        })}

        {loading && items.length === 0 && (
          <div className="grid min-h-40 place-items-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {!loading && items.length === 0 && (
          <p className="border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{t('matches.empty')}</p>
        )}
      </div>

      {hasMore && (
        <AppButton
          intent="neutral"
          size="lg"
          loading={loadingMore}
          onClick={loadMore}
          className="min-h-12 font-display tracking-[0.08em] uppercase"
        >
          {t('matches.loadMore')}
        </AppButton>
      )}
    </div>
  )
}
