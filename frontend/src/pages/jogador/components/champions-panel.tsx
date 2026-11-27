import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatPercent, kdaRatio, winRate } from '../lol-format'
import type { Region } from '../../../components/app-riot-id-search'
import { getChampionStats } from '../services/jogador-service'
import { ChampionsSkeleton, panelTitleClass } from './panel-skeleton'

export function ChampionsPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getChampionStats(region, puuid), [region, puuid])
  const { data } = useLoaded(loader)

  if (!data) return <ChampionsSkeleton />

  return (
    <section className="flex flex-col gap-3">
      <h2 className={panelTitleClass}>{t('champions.scope')}</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {data.map((champion) => {
          const rate = winRate(champion.wins, champion.games - champion.wins)
          return (
            <li key={champion.championName} className="flex items-center gap-3 border bg-card px-4 py-3.5">
              <AppChampionIcon name={champion.championName} championKey={champion.championKey} size="lg" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-semibold">{champion.championName}</span>
                <span className="text-xs text-muted-foreground">
                  {t('champions.games', { count: champion.games })} ·{' '}
                  <span className={cn('font-semibold', rate >= 0.5 ? 'text-win' : 'text-loss')}>
                    {formatPercent(rate)}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {kdaRatio(t, champion.kills, champion.deaths, champion.assists)}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
