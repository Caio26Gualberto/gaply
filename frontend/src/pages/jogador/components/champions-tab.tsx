import { Loader2 } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatPercent, kdaRatio, winRate } from '../lol-format'
import { getChampionStats } from '../services/jogador-service'

export function ChampionsTab({ puuid }: { puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getChampionStats(puuid), [puuid])
  const { data, loading } = useLoaded(loader)

  if (loading || !data) {
    return (
      <div className="grid min-h-40 place-items-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t('champions.scope')}</p>
      <ul className="flex flex-col gap-1.5">
        {data.map((champion) => {
          const rate = winRate(champion.wins, champion.games - champion.wins)
          return (
            <li key={champion.championName} className="flex flex-wrap items-center gap-4 border bg-card px-4 py-3">
              <AppChampionIcon name={champion.championName} size="sm" />
              <span className="min-w-[120px] flex-1 font-semibold">{champion.championName}</span>
              <span className="w-24 text-[13px] text-muted-foreground">{t('champions.games', { count: champion.games })}</span>
              <span className={cn('w-16 text-[13px] font-semibold', rate >= 0.5 ? 'text-win' : 'text-loss')}>
                {formatPercent(rate)}
              </span>
              <span className="w-24 text-[13px] text-muted-foreground">
                {kdaRatio(t, champion.kills, champion.deaths, champion.assists)}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
