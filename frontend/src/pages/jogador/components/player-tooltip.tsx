import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Tooltip as TooltipPrimitive } from 'radix-ui'

import { cn } from '../../../lib/utils'
import { rankLabel, tierTextClass } from '../lol-format'
import type { RankBriefDto } from '../services/jogador-service'
import { TierEmblem } from './tier-emblem'

type PlayerTooltipProps = {
  gameName: string
  tagLine: string
  rank: RankBriefDto | null
  flexRank?: RankBriefDto | null
  children: ReactNode
}

export function PlayerTooltip({ gameName, tagLine, rank, flexRank, children }: PlayerTooltipProps) {
  const { t } = useTranslation('jogador')
  const showQueues = flexRank !== undefined
  const lines = showQueues
    ? [
        { queue: 'RANKED_SOLO_5x5', rank },
        { queue: 'RANKED_FLEX_SR', rank: flexRank ?? null },
      ].filter((line): line is { queue: string; rank: RankBriefDto } => line.rank !== null)
    : rank
      ? [{ queue: null, rank }]
      : []
  const lead = lines[0]?.rank ?? null
  const tierStyle = lead ? ({ '--tier': `var(--tier-${lead.tier.toLowerCase()})` } as CSSProperties) : undefined

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="top"
          sideOffset={8}
          collisionPadding={8}
          style={tierStyle}
          className="card-tooltip z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none"
        >
          <div className="card-tooltip-face flex items-center gap-2.5 py-2.5 pr-3.5 pl-2.5">
            {lead && <TierEmblem tier={lead.tier} className="relative size-10" />}
            <span className="relative flex flex-col gap-px">
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {gameName}
                <span className="font-medium text-subtle-foreground">#{tagLine}</span>
              </span>
              {lines.map((line) => (
                <span
                  key={line.queue ?? 'rank'}
                  className={cn('font-display text-[11px] font-semibold tracking-[0.1em] whitespace-nowrap uppercase', tierTextClass[line.rank.tier])}
                >
                  {line.queue && <span className="text-subtle-foreground">{t(`rankedQueue.${line.queue}`)} · </span>}
                  {rankLabel(t, line.rank.tier, line.rank.division)} · {t('lp', { value: line.rank.leaguePoints })}
                </span>
              ))}
            </span>
          </div>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
