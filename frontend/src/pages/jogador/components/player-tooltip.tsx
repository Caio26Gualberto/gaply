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
  children: ReactNode
}

export function PlayerTooltip({ gameName, tagLine, rank, children }: PlayerTooltipProps) {
  const { t } = useTranslation('jogador')
  const tierStyle = rank ? ({ '--tier': `var(--tier-${rank.tier.toLowerCase()})` } as CSSProperties) : undefined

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
            {rank && <TierEmblem tier={rank.tier} className="relative size-10" />}
            <span className="relative flex flex-col gap-px">
              <span className="text-[13px] font-semibold whitespace-nowrap">
                {gameName}
                <span className="font-medium text-subtle-foreground">#{tagLine}</span>
              </span>
              {rank && (
                <span className={cn('font-display text-[11px] font-semibold tracking-[0.1em] whitespace-nowrap uppercase', tierTextClass[rank.tier])}>
                  {rankLabel(t, rank.tier, rank.division)} · {t('lp', { value: rank.leaguePoints })}
                </span>
              )}
            </span>
          </div>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
