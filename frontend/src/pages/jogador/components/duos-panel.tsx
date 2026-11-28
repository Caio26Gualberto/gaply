import type { CSSProperties, ReactNode } from 'react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Tooltip as TooltipPrimitive } from 'radix-ui'

import { dataDragonImage } from '../../../api/data-dragon'
import { AppChampionIcon } from '../../../components/app-champion-icon'
import { AppGameImage } from '../../../components/app-game-image'
import type { Region } from '../../../components/app-riot-id-search'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { playerPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatPercent, rankLabel, tierTextClass, winRate } from '../lol-format'
import { getTeammateRanks, getTeammates } from '../services/jogador-service'
import type { RankBriefDto, TeammateStatsDto } from '../services/jogador-service'
import { DuosSkeleton, panelTitleClass } from './panel-skeleton'
import { TierEmblem } from './tier-emblem'

const tooltipGames = 5

export function DuosPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getTeammates(region, puuid), [region, puuid])
  const { data: teammates } = useLoaded(loader)
  const ranksLoader = useCallback(() => getTeammateRanks(region, puuid), [region, puuid])
  const { data: fetched } = useLoaded(ranksLoader)

  if (!teammates) return <DuosSkeleton />

  const data = fetched
    ? teammates.map((mate) => {
        const found = fetched.ranks.find((entry) => entry.puuid === mate.puuid)
        return found ? { ...mate, rank: found.rank, flexRank: found.flexRank } : mate
      })
    : teammates

  return (
    <section className="flex flex-col gap-3">
      <h2 className={panelTitleClass}>{t('duos.scope')}</h2>
      {data.length === 0 ? (
        <p className="border bg-card px-4 py-3.5 text-sm text-muted-foreground">{t('duos.empty')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {data.map((mate) => (
            <DuoCard key={mate.puuid} mate={mate} region={region} />
          ))}
        </ul>
      )}
    </section>
  )
}

function MateIcon({ mate, className }: { mate: TeammateStatsDto; className?: string }) {
  const version = useDataDragonVersion()
  const src = version && mate.profileIconId > 0 ? dataDragonImage.profileIcon(version, mate.profileIconId) : null
  const initials = mate.gameName.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?'
  return <AppGameImage src={src} className={cn('shrink-0 font-semibold text-muted-foreground', className)} fallback={initials} />
}

function DuoCard({ mate, region }: { mate: TeammateStatsDto; region: Region }) {
  const { t } = useTranslation('jogador')
  const losses = mate.games - mate.wins
  const rate = winRate(mate.wins, losses)

  return (
    <li className="min-w-0">
      <DuoTooltip mate={mate}>
        <Link
          to={playerPath({ region, gameName: mate.gameName, tagLine: mate.tagLine })}
          className="group flex h-full min-w-0 flex-col gap-3 border bg-card px-4 py-3.5 outline-none transition-colors hover:border-primary/40 focus-visible:border-primary"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <MateIcon mate={mate} className="size-10 text-xs" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold group-hover:text-primary group-focus-visible:text-primary">{mate.gameName}</span>
              <span className="truncate text-xs text-subtle-foreground">#{mate.tagLine}</span>
            </span>
          </span>
          <span className="flex items-end justify-between gap-2">
            <span className="flex min-w-0 flex-col gap-1.5">
              <span
                role="img"
                aria-label={t('duos.resultsLabel', { wins: mate.wins, losses })}
                className="flex flex-wrap gap-[3px]"
              >
                {mate.together.map((game, index) => (
                  <span key={index} className={cn('size-2', game.win ? 'bg-win' : 'bg-loss')} />
                ))}
              </span>
              <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                <span className="text-win">{t('summary.wins', { count: mate.wins })}</span>{' '}
                <span className="text-loss">{t('summary.losses', { count: losses })}</span> ·{' '}
                {t('duos.together', { count: mate.games })}
              </span>
            </span>
            <span className={cn('font-display text-[22px] leading-none font-bold', rate >= 0.5 ? 'text-win' : 'text-loss')}>
              {formatPercent(rate)}
            </span>
          </span>
        </Link>
      </DuoTooltip>
    </li>
  )
}

function DuoTooltip({ mate, children }: { mate: TeammateStatsDto; children: ReactNode }) {
  const { t } = useTranslation('jogador')
  const losses = mate.games - mate.wins
  const lines = [
    { queue: 'RANKED_SOLO_5x5', rank: mate.rank },
    { queue: 'RANKED_FLEX_SR', rank: mate.flexRank },
  ].filter((line): line is { queue: string; rank: RankBriefDto } => line.rank !== null)
  const lead = lines[0]?.rank ?? null
  const tierStyle = lead ? ({ '--tier': `var(--tier-${lead.tier.toLowerCase()})` } as CSSProperties) : undefined
  const shown = mate.together.slice(0, tooltipGames)
  const hidden = mate.together.length - shown.length

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="top"
          sideOffset={8}
          collisionPadding={8}
          style={tierStyle}
          className="card-tooltip z-50 w-[290px] animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none"
        >
          <div className="card-tooltip-face flex flex-col gap-2.5 px-3.5 py-3">
            <div className="relative flex items-center gap-2.5">
              <MateIcon mate={mate} className="size-10 text-xs" />
              <span className="flex min-w-0 flex-col gap-px">
                <span className="text-[13px] font-semibold break-words">
                  {mate.gameName}
                  <span className="font-medium text-subtle-foreground">#{mate.tagLine}</span>
                </span>
                {lines.length === 0 && (
                  <span className="text-[11px] text-subtle-foreground">
                    {t('level')} {mate.summonerLevel}
                  </span>
                )}
              </span>
              {lead && <TierEmblem tier={lead.tier} className="ml-auto size-10 shrink-0" />}
            </div>
            {lines.length > 0 && (
              <span className="relative flex flex-col gap-0.5">
                {lines.map((line) => (
                  <span
                    key={line.queue}
                    className={cn('font-display text-[11px] font-semibold tracking-[0.1em] uppercase', tierTextClass[line.rank.tier])}
                  >
                    <span className="text-subtle-foreground">{t(`rankedQueue.${line.queue}`)} · </span>
                    {rankLabel(t, line.rank.tier, line.rank.division)} · {t('lp', { value: line.rank.leaguePoints })}
                  </span>
                ))}
              </span>
            )}
            <span className="relative text-xs text-muted-foreground tabular-nums">
              <span className="text-win">{t('summary.wins', { count: mate.wins })}</span>{' '}
              <span className="text-loss">{t('summary.losses', { count: losses })}</span> ·{' '}
              {formatPercent(winRate(mate.wins, losses))}
              {lines.length > 0 && mate.summonerLevel > 0 && (
                <>
                  {' '}
                  · {t('level')} {mate.summonerLevel}
                </>
              )}
            </span>
            <span className={cn('relative', panelTitleClass, 'text-[10px] tracking-[0.12em]')}>
              {t('duos.recent', { name: mate.gameName })}
            </span>
            <ul className="relative flex flex-col gap-1">
              {shown.map((game, index) => (
                <li key={index} className="flex items-center gap-1.5 text-xs">
                  <span aria-hidden="true" className={cn('h-5 w-[3px] shrink-0', game.win ? 'bg-win' : 'bg-loss')} />
                  <AppChampionIcon name={game.championName} championKey={game.championKey} className="size-5 text-[8px]" />
                  <span aria-hidden="true" className="text-subtle-foreground">+</span>
                  <AppChampionIcon name={game.mateChampionName} championKey={game.mateChampionKey} className="size-5 text-[8px]" />
                  <span className={cn('ml-auto tabular-nums', game.win ? 'text-win' : 'text-loss')}>
                    {t(game.win ? 'result.win' : 'result.loss')}
                  </span>
                  <span className="w-14 text-right text-muted-foreground tabular-nums">
                    {game.mateKills}/{game.mateDeaths}/{game.mateAssists}
                  </span>
                </li>
              ))}
            </ul>
            <span className="relative text-[11px] text-subtle-foreground">
              {hidden > 0 && <>{t('duos.more', { count: hidden })} · </>}
              {t('duos.open')}
            </span>
          </div>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
