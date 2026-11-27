import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import { isRegion } from '../../../components/app-riot-id-search'
import { playerPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import { formatCompact, formatNumber, positionLabel, rankLabel } from '../lol-format'
import type { ParticipantDto, Position } from '../services/jogador-service'
import { ItemSlots } from './item-slots'
import { PlayerTooltip } from './player-tooltip'
import { TierEmblem } from './tier-emblem'

const lanes: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

type LaneDuelsProps = {
  participants: ParticipantDto[]
  selfPuuid: string
  ranksLoading: boolean
}

type SideProps = {
  player: ParticipantDto
  side: 'blue' | 'red'
  self: boolean
  maxDamage: number
  rankLoading: boolean
}

function DuelSide({ player, side, self, maxDamage, rankLoading }: SideProps) {
  const { t } = useTranslation('jogador')
  const { region } = useParams()
  const mirrored = side === 'red'
  const damageShare = `${Math.round((player.totalDamageDealtToChampions / maxDamage) * 100)}%`

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3.5 py-2.5',
        mirrored ? 'flex-row-reverse border-r-[3px] border-team-red text-right' : 'border-l-[3px] border-team-blue',
        self && 'bg-primary/5',
      )}
    >
      <AppChampionIcon name={player.championName} championKey={player.championKey} level={player.champLevel} levelSide={mirrored ? 'left' : 'right'} />
      <span className={cn('flex w-[140px] min-w-0 flex-col', mirrored && 'items-end')}>
        <PlayerTooltip gameName={player.gameName} tagLine={player.tagLine} rank={player.rank}>
          <Link
            to={playerPath({ region: isRegion(region) ? region : 'br', gameName: player.gameName, tagLine: player.tagLine })}
            className={cn('max-w-full truncate text-[13px] font-semibold hover:underline', self ? 'text-primary' : 'text-foreground')}
          >
            {player.gameName}
            <span className="font-normal text-subtle-foreground">#{player.tagLine}</span>
          </Link>
        </PlayerTooltip>
        {player.rank ? (
          <span
            title={rankLabel(t, player.rank.tier, player.rank.division)}
            className={cn('flex items-center gap-1 text-[11px] text-muted-foreground', mirrored && 'flex-row-reverse')}
          >
            <TierEmblem tier={player.rank.tier} className="-my-1 size-6" />
            <span className="sr-only">{rankLabel(t, player.rank.tier, player.rank.division)} </span>
            <span aria-hidden="true">{player.rank.division}</span>
            <span className="font-semibold text-foreground">{t('lp', { value: player.rank.leaguePoints })}</span>
          </span>
        ) : rankLoading ? (
          <span aria-hidden="true" className="mt-1 h-2.5 w-16 animate-pulse bg-accent motion-reduce:animate-none" />
        ) : (
          <span className="text-[11px] text-muted-foreground">{t('unranked')}</span>
        )}
      </span>
      <span className={cn('flex w-24 flex-col', mirrored && 'items-end')}>
        <span className="text-sm font-semibold">
          {player.kills} / {player.deaths} / {player.assists}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {t('csShort', { value: player.totalMinionsKilled })} · {formatCompact(player.goldEarned)}
        </span>
      </span>
      <span className={cn('flex min-w-[60px] flex-1 flex-col gap-1', mirrored && 'items-end')}>
        <span className="text-[11px] text-muted-foreground">
          {t('damageValue', { value: formatNumber(player.totalDamageDealtToChampions) })}
        </span>
        <span aria-hidden="true" className={cn('flex h-1.5 w-full bg-accent', mirrored && 'justify-end')}>
          <span className={cn('h-1.5', mirrored ? 'bg-team-red' : 'bg-team-blue')} style={{ width: damageShare }} />
        </span>
      </span>
      <ItemSlots items={player.items} size="sm" />
    </div>
  )
}

export function LaneDuels({ participants, selfPuuid, ranksLoading }: LaneDuelsProps) {
  const { t } = useTranslation('jogador')
  const maxDamage = Math.max(1, ...participants.map((p) => p.totalDamageDealtToChampions))

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[1080px] flex-col gap-1.5">
        {lanes.map((lane) => {
          const blue = participants.find((p) => p.teamId === 100 && p.position === lane)
          const red = participants.find((p) => p.teamId === 200 && p.position === lane)
          if (!blue || !red) return null
          const diff = blue.goldEarned - red.goldEarned
          return (
            <div key={lane} className="grid grid-cols-[minmax(0,1fr)_96px_minmax(0,1fr)] border bg-card">
              <DuelSide player={blue} side="blue" self={blue.puuid === selfPuuid} maxDamage={maxDamage} rankLoading={ranksLoading} />
              <div className="flex flex-col items-center justify-center gap-0.5 border-x bg-header">
                <span className="font-display text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  {positionLabel(t, lane)}
                </span>
                <span className={cn('text-xs font-semibold', diff >= 0 ? 'text-team-blue' : 'text-team-red')}>
                  {diff > 0 ? '+' : ''}
                  {formatCompact(diff)}
                </span>
                <span className="text-[10px] text-subtle-foreground">{t('goldDiffEnd')}</span>
              </div>
              <DuelSide player={red} side="red" self={red.puuid === selfPuuid} maxDamage={maxDamage} rankLoading={ranksLoading} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
