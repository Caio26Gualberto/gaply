import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import type { Region } from '../../../components/app-riot-id-search'
import { cn } from '../../../lib/utils'
import {
  formatDecimal,
  formatDuration,
  formatPercent,
  formatRelative,
  kdaRatio,
  multiKillKey,
  queueLabel,
} from '../lol-format'
import type { MatchDto, ParticipantDto } from '../services/jogador-service'
import { ItemSlots, RuneSlots, SpellSlots } from './item-slots'
import { MatchDetail } from './match-detail'

type MatchRowProps = {
  region: Region
  match: MatchDto
  self: ParticipantDto
  expanded: boolean
  onToggle: () => void
}

export function MatchRow({ region, match, self, expanded, onToggle }: MatchRowProps) {
  const { t } = useTranslation('jogador')
  const team = match.teams.find((item) => item.teamId === self.teamId)
  const win = team?.win ?? false
  const teamKills = Math.max(1, team?.kills ?? 1)
  const minutes = match.gameDurationSeconds / 60
  const panelId = `match-${match.matchId}`
  const multiKill = multiKillKey[self.largestMultiKill]
  const hasDetail = match.participants.length === 10 && match.teams.length === 2
  const [rendered, setRendered] = useState(expanded)
  if (expanded && !rendered) setRendered(true)
  const closing = rendered && !expanded
  if (closing && typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) setRendered(false)

  return (
    <article className={cn('relative border bg-card', expanded && 'border-primary/40')}>
      {expanded && hasDetail && (
        <svg aria-hidden="true" className="detail-orbit">
          <rect pathLength={100} className="orbit-trail" />
          <rect pathLength={100} className="orbit-head" />
        </svg>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-2.5">
        <span aria-hidden="true" className={cn('w-1 self-stretch', win ? 'bg-win' : 'bg-loss')} />
        <span className={cn('w-16 font-display text-sm font-bold', win ? 'text-win' : 'text-loss')}>
          {win ? t('result.win') : t('result.loss')}
        </span>

        <span className="flex w-[230px] items-center gap-2">
          <AppChampionIcon name={self.championName} championKey={self.championKey} level={self.champLevel} />
          <SpellSlots spells={self.summonerSpells} size="sm" />
          <RuneSlots keystoneIcon={self.keystoneIcon} secondaryStyleIcon={self.secondaryStyleIcon} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{self.championName}</span>
            <span className="text-xs text-muted-foreground">{queueLabel(t, match.queueId)}</span>
          </span>
        </span>

        <span className="flex w-[120px] flex-col">
          <span className="font-display text-base font-bold">
            {self.kills} / <span className="text-loss">{self.deaths}</span> / {self.assists}
          </span>
          <span className="text-xs text-muted-foreground">{kdaRatio(t, self.kills, self.deaths, self.assists)}</span>
        </span>

        <span className="hidden w-[104px] flex-col text-xs text-muted-foreground md:flex">
          <span>
            <strong className="text-foreground">{self.totalMinionsKilled}</strong>{' '}
            {t('csPerMin', { value: formatDecimal(self.totalMinionsKilled / minutes, 1) })}
          </span>
          <span>
            <strong className="text-foreground">{formatPercent((self.kills + self.assists) / teamKills)}</strong>{' '}
            {t('killParticipation')}
          </span>
        </span>

        <span className="hidden sm:flex">
          <ItemSlots items={self.items} />
        </span>

        {multiKill && (
          <span className="bg-highlight px-1.5 py-0.5 text-[11px] font-semibold text-highlight-foreground">
            {t(multiKill)}
          </span>
        )}

        <span className="ml-auto flex flex-col items-end text-xs text-muted-foreground">
          <span>{formatRelative(match.gameEndTimestamp)}</span>
          <span>{formatDuration(match.gameDurationSeconds)}</span>
        </span>

        {hasDetail ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={expanded ? t('detail.collapse') : t('detail.expand')}
            className={cn(
              'grid size-11 place-items-center border outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
              expanded ? 'border-primary bg-secondary text-primary' : 'border-input text-muted-foreground hover:text-foreground',
            )}
          >
            <ChevronDown className={cn('size-4 transition-transform motion-reduce:transition-none', expanded && 'rotate-180')} />
          </button>
        ) : (
          <span aria-hidden="true" className="size-11" />
        )}
      </div>

      {rendered && hasDetail && (
        <div
          id={panelId}
          className={closing ? 'detail-close' : 'detail-open'}
          onAnimationEnd={(event) => {
            if (closing && event.target === event.currentTarget) setRendered(false)
          }}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="bg-header px-4 pb-5">
              <MatchDetail region={region} match={match} selfPuuid={self.puuid} />
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
