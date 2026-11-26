import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'
import { formatPercent, rankLabel, tierTextClass, winRate } from '../lol-format'
import type { RankDto, RankedQueue } from '../services/jogador-service'
import { TierEmblem } from './tier-emblem'

type RankCardProps = {
  queue: RankedQueue
  rank: RankDto | undefined
}

export function RankCard({ queue, rank }: RankCardProps) {
  const { t } = useTranslation('jogador')

  return (
    <div className="flex min-w-[230px] flex-1 items-center gap-3.5 border bg-card px-4 py-3.5 sm:flex-none">
      {rank ? (
        <>
          <TierEmblem tier={rank.tier} className="-my-2 size-16" />
          <div className="flex flex-col gap-px">
            <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {t(`rankedQueue.${queue}`)}
            </span>
            <span className={cn('font-display text-lg font-bold', tierTextClass[rank.tier])}>
              {rankLabel(t, rank.tier, rank.division)}{' '}
              <span className="text-sm text-foreground">{t('lp', { value: rank.leaguePoints })}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              {t('winsLosses', { wins: rank.wins, losses: rank.losses })} ·{' '}
              {formatPercent(winRate(rank.wins, rank.losses))}
            </span>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-px">
          <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            {t(`rankedQueue.${queue}`)}
          </span>
          <span className="font-display text-lg font-bold text-muted-foreground">{t('unranked')}</span>
        </div>
      )}
    </div>
  )
}
