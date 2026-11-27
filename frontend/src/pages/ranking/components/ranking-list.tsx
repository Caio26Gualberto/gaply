import { Fragment, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AppButton } from '../../../components/app-button'
import type { Region } from '../../../components/app-riot-id-search'
import { formatNumber } from '../../jogador/lol-format'
import { TierEmblem } from '../../jogador/components/tier-emblem'
import type { RankingEntryDto } from '../services/ranking-service'
import { PlayerIcon, PlayerName, WinLoss } from './ranking-player'

export const firstBatch = 50
export const nextBatch = 20

type RankingListProps = {
  entries: RankingEntryDto[]
  region: Region
  challengerCutoff: number | null
}

export function RankingList({ entries, region, challengerCutoff }: RankingListProps) {
  const { t } = useTranslation('ranking')
  const [visible, setVisible] = useState(Math.min(firstBatch, entries.length))
  const sentinel = useRef<HTMLDivElement>(null)
  const remaining = entries.length - visible

  useEffect(() => {
    const target = sentinel.current
    if (!target || remaining <= 0) return
    const observer = new IntersectionObserver(
      (observed) => {
        if (observed.some((item) => item.isIntersecting))
          setVisible((current) => Math.min(current + nextBatch, entries.length))
      },
      { rootMargin: '400px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [remaining, entries.length])

  const firstGrandmaster = entries.find((entry) => entry.tier === 'GRANDMASTER')?.position

  return (
    <div className="flex flex-col gap-3">
      <ol className="border bg-card" aria-label={t('listLabel')}>
        {entries.slice(0, visible).map((entry) => (
          <Fragment key={entry.puuid}>
            {entry.position === firstGrandmaster && entry.position > 1 && (
              <li className="flex items-center gap-2.5 border-y border-dashed border-tier-challenger/55 bg-tier-challenger/10 px-3 py-2 font-display text-[11.5px] font-semibold tracking-[0.12em] text-tier-challenger uppercase">
                <TierEmblem tier="CHALLENGER" className="size-4" />
                {t('cutline')}
                {challengerCutoff !== null && (
                  <span className="ml-auto font-sans text-xs font-medium tracking-normal text-muted-foreground normal-case">
                    {t('cutoffShort', { value: formatNumber(challengerCutoff) })}
                  </span>
                )}
              </li>
            )}
            <li className="grid grid-cols-[36px_28px_minmax(0,1fr)_56px] items-center gap-2.5 border-b px-3 py-1.5 last:border-b-0 hover:bg-accent sm:grid-cols-[44px_28px_minmax(0,1fr)_auto_64px]">
              <span className="font-display font-bold text-muted-foreground tabular-nums">{entry.position}</span>
              <PlayerIcon entry={entry} />
              <PlayerName entry={entry} region={region} />
              <span className="hidden sm:inline">
                <WinLoss entry={entry} />
              </span>
              <span className="text-right font-display font-bold tabular-nums">{formatNumber(entry.leaguePoints)}</span>
            </li>
          </Fragment>
        ))}
      </ol>

      {remaining > 0 && (
        <div ref={sentinel} className="flex justify-center">
          <AppButton intent="secondary" onClick={() => setVisible((current) => Math.min(current + nextBatch, entries.length))}>
            {t('showMore', { count: Math.min(nextBatch, remaining) })}
          </AppButton>
        </div>
      )}
    </div>
  )
}
