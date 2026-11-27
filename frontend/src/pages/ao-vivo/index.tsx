import { Ban, ChevronLeft, Loader2, RefreshCw } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { AppButton } from '../../components/app-button'
import { AppChampionIcon } from '../../components/app-champion-icon'
import { isRegion } from '../../components/app-riot-id-search'
import type { Region } from '../../components/app-riot-id-search'
import { usePolling } from '../../hooks/use-polling'
import { playerPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import { RuneSlots, SpellSlots } from '../jogador/components/item-slots'
import { PlayerTooltip } from '../jogador/components/player-tooltip'
import { TierEmblem } from '../jogador/components/tier-emblem'
import { useLoaded } from '../jogador/hooks/use-loaded'
import {
  formatDuration,
  formatPercent,
  positionLabel,
  queueLabel,
  rankLabel,
  tierTextClass,
  winRate,
} from '../jogador/lol-format'
import { getPlayerProfile } from '../jogador/services/jogador-service'
import type { Position, TeamId } from '../jogador/services/jogador-service'
import { getLiveRanks, getLiveStatus } from './services/ao-vivo-service'
import type { LiveParticipantDto } from './services/ao-vivo-service'

const lanes: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

type Ban = { championKey: string; championName: string }

function Bans({ champions, align }: { champions: Ban[]; align: 'start' | 'end' }) {
  const { t } = useTranslation('ao-vivo')
  return (
    <ul aria-label={t('bans')} className={cn('flex gap-1', align === 'end' && 'justify-end')}>
      {champions.map((ban, index) =>
        ban.championKey ? (
          <li key={`${ban.championKey}-${index}`} className="relative">
            <AppChampionIcon
              name={ban.championName}
              championKey={ban.championKey}
              size="sm"
              className="opacity-70 grayscale-[60%]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,transparent_48.5%,var(--loss)_48.5%,var(--loss)_51.5%,transparent_51.5%)]"
            />
          </li>
        ) : (
          <li key={`none-${index}`} title={t('noBan')} className="grid size-9 place-items-center border border-dashed border-input bg-header text-subtle-foreground">
            <Ban className="size-4" aria-hidden="true" />
            <span className="sr-only">{t('noBan')}</span>
          </li>
        ),
      )}
    </ul>
  )
}

type SideProps = {
  player: LiveParticipantDto
  side: 'blue' | 'red'
  region: Region
  self: boolean
  rankLoading: boolean
}

function Side({ player, side, region, self, rankLoading }: SideProps) {
  const { t } = useTranslation(['ao-vivo', 'jogador'])
  const mirrored = side === 'red'
  const rank = player.rank

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3.5 py-3',
        mirrored ? 'flex-row-reverse border-r-[3px] border-team-red text-right' : 'border-l-[3px] border-team-blue',
        self && 'bg-primary/5',
      )}
    >
      <AppChampionIcon name={player.championName} championKey={player.championKey} size="lg" />
      <SpellSlots spells={player.summonerSpells} />
      <RuneSlots keystoneIcon={player.keystoneIcon} secondaryStyleIcon={player.secondaryStyleIcon} />
      <span className={cn('flex min-w-0 flex-1 flex-col', mirrored && 'items-end')}>
        <PlayerTooltip gameName={player.gameName} tagLine={player.tagLine} rank={rank}>
          <Link
            to={playerPath({ region, gameName: player.gameName, tagLine: player.tagLine })}
            className={cn('max-w-full truncate text-sm font-semibold hover:underline', self ? 'text-primary' : 'text-foreground')}
          >
            {player.gameName}
            <span className="font-normal text-subtle-foreground">#{player.tagLine}</span>
          </Link>
        </PlayerTooltip>
        <span className="text-xs text-muted-foreground">{player.championName}</span>
      </span>
      {rank ? (
        <span className={cn('flex items-center gap-1.5', mirrored && 'flex-row-reverse')}>
          <span className={cn('flex flex-col', mirrored ? 'items-start' : 'items-end')}>
            <span className={cn('font-display text-sm font-bold', tierTextClass[rank.tier])}>
              {rankLabel(t, rank.tier, rank.division)}
            </span>
            <span className="text-xs text-muted-foreground">
              {t('jogador:lp', { value: rank.leaguePoints })} ·{' '}
              <span className={winRate(rank.wins, rank.losses) >= 0.5 ? 'text-win' : 'text-loss'}>
                {formatPercent(winRate(rank.wins, rank.losses))}
              </span>
            </span>
          </span>
          <TierEmblem tier={rank.tier} className="size-10" />
        </span>
      ) : rankLoading ? (
        <span aria-hidden="true" className="h-3 w-20 animate-pulse bg-accent motion-reduce:animate-none" />
      ) : (
        <span className="text-xs text-muted-foreground">{t('jogador:unranked')}</span>
      )}
    </div>
  )
}

export function AoVivoPage() {
  const { t } = useTranslation(['ao-vivo', 'jogador'])
  const params = useParams()
  const region = isRegion(params.region) ? params.region : null
  const gameName = params.gameName ?? ''
  const tagLine = params.tagLine ?? ''
  const [now, setNow] = useState(() => Date.now())

  const loader = useCallback(async () => {
    if (!region) throw new Error('region')
    const profile = await getPlayerProfile({ region, gameName, tagLine })
    const status = await getLiveStatus(region, profile.puuid)
    return status.game ? { puuid: profile.puuid, game: status.game } : null
  }, [region, gameName, tagLine])
  const { data: live, loading, failed, reload } = useLoaded(loader)
  const ranksLoader = useCallback(
    () => (region && live ? getLiveRanks(region, live.puuid) : Promise.resolve(null)),
    [region, live],
  )
  const { data: ranks, loading: ranksLoading } = useLoaded(ranksLoader)
  const game = useMemo(() => {
    if (!live) return null
    if (!ranks) return live.game
    const byPuuid = new Map(ranks.ranks.map((item) => [item.puuid, item.rank]))
    return {
      ...live.game,
      participants: live.game.participants.map((p) => (byPuuid.has(p.puuid) ? { ...p, rank: byPuuid.get(p.puuid) ?? null } : p)),
    }
  }, [live, ranks])
  usePolling(() => setNow(Date.now()), game ? 1000 : 0)

  const backLink = region && (
    <Link
      to={playerPath({ region, gameName, tagLine })}
      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden="true" />
      {t('back', { riotId: `${gameName} #${tagLine}` })}
    </Link>
  )

  if (loading && !game) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-muted-foreground" aria-busy="true">
        <Loader2 className="size-7 animate-spin" />
      </div>
    )
  }

  if (failed || !game || !region || !live) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-[640px] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-3xl">{failed ? t('jogador:loadError.title') : t('notInGame.title')}</h1>
        <p className="text-muted-foreground">
          {failed ? t('jogador:loadError.unavailable') : t('notInGame.description', { riotId: `${gameName}#${tagLine}` })}
        </p>
        {failed && (
          <AppButton intent="neutral" size="sm" onClick={reload}>
            {t('jogador:loadError.retry')}
          </AppButton>
        )}
        {backLink}
      </div>
    )
  }

  const elapsed = game.gameStartTime ? Math.max(0, (now - new Date(game.gameStartTime).getTime()) / 1000) : 0
  const bansOf = (teamId: TeamId) => game.bans.filter((ban) => ban.teamId === teamId)
  const selfPuuid = live.puuid

  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 pt-6 pb-16 sm:px-6">
      {backLink}

      <section className="grid grid-cols-1 items-center gap-5 border bg-card px-5 py-4.5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold text-team-blue uppercase">{t('jogador:team.blue')}</h2>
          <Bans champions={bansOf(100)} align="start" />
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <span className="flex items-center gap-2 border border-live bg-live/10 px-2.5 py-1 font-display text-xs font-bold tracking-[0.08em] text-live uppercase">
            <span aria-hidden="true" className="live-dot" />
            {t('live')}
          </span>
          <h1 className="text-4xl tabular-nums">
            <span className="sr-only">{t('elapsed')} </span>
            {formatDuration(elapsed)}
          </h1>
          <span className="text-[13px] text-muted-foreground">
            {queueLabel(t, game.queueId)} · {t('map')}
          </span>
          <AppButton intent="ghost" size="sm" loading={loading} onClick={reload}>
            {!loading && <RefreshCw aria-hidden="true" />}
            {t('refresh')}
          </AppButton>
        </div>

        <div className="flex flex-col gap-2 md:items-end">
          <h2 className="font-display text-lg font-bold text-team-red uppercase">{t('jogador:team.red')}</h2>
          <Bans champions={bansOf(200)} align="end" />
        </div>
      </section>

      <div className="overflow-x-auto">
        <div className="flex min-w-[980px] flex-col gap-1.5">
          {lanes.map((lane) => {
            const blue = game.participants.find((p) => p.teamId === 100 && p.inferredPosition === lane)
            const red = game.participants.find((p) => p.teamId === 200 && p.inferredPosition === lane)
            if (!blue || !red) return null
            return (
              <div key={lane} className="grid grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] border bg-card">
                <Side player={blue} side="blue" region={region} self={blue.puuid === selfPuuid} rankLoading={ranksLoading} />
                <div className="grid place-items-center border-x bg-header">
                  <span className="font-display text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    {positionLabel(t, lane)}
                  </span>
                </div>
                <Side player={red} side="red" region={region} self={red.puuid === selfPuuid} rankLoading={ranksLoading} />
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-xs text-subtle-foreground">{t('positionsInferred')}</p>
    </div>
  )
}
