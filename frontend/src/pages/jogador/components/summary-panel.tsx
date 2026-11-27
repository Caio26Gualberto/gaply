import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/ui/tooltip'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatDecimal, formatPercent, positionLabel } from '../lol-format'
import type { Region } from '../../../components/app-riot-id-search'
import { getRecentSummary } from '../services/jogador-service'
import { panelTitleClass, SummarySkeleton } from './panel-skeleton'

export function SummaryPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getRecentSummary(region, puuid), [region, puuid])
  const { data: summary } = useLoaded(loader)

  if (!summary) return <SummarySkeleton />

  const games = summary.results.length
  const wins = summary.results.filter((game) => game.win).length
  const losses = games - wins
  const perGame = (value: number) => formatDecimal(value / Math.max(1, games), 1)
  const totalPositions = summary.positions.reduce((sum, item) => sum + item.games, 0)
  const ratio = summary.deaths === 0 ? null : (summary.kills + summary.assists) / summary.deaths

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <section className="flex flex-col gap-3 border bg-card px-4.5 py-4 sm:col-span-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className={panelTitleClass}>{t('summary.title', { count: games })}</h2>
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
          {summary.results.map((game, index) => (
            <Tooltip key={index}>
              <TooltipTrigger asChild>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <AppChampionIcon name={game.championName} championKey={game.championKey} className="size-auto aspect-square w-full text-[9px]" />
                  <span aria-hidden="true" className={cn('h-1', game.win ? 'bg-win' : 'bg-loss')} />
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {game.championName} ·{' '}
                <span className={game.win ? 'text-win' : 'text-loss'}>
                  {t(game.win ? 'result.win' : 'result.loss')}
                </span>{' '}
                · {game.kills}/{game.deaths}/{game.assists}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-1 border bg-card px-4.5 py-4">
        <h2 className={panelTitleClass}>{t('summary.kda')}</h2>
        <span className="font-display text-[28px] font-bold">
          {ratio === null ? t('kda.perfect') : formatDecimal(ratio)}
        </span>
        <span className="text-[13px] text-muted-foreground">
          {perGame(summary.kills)} / {perGame(summary.deaths)} / {perGame(summary.assists)}
        </span>
      </section>

      <section className="flex flex-col gap-2 border bg-card px-4.5 py-4">
        <h2 className={panelTitleClass}>{t('summary.positions')}</h2>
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
