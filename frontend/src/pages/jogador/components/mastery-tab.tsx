import { Loader2 } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import { useLoaded } from '../hooks/use-loaded'
import { formatNumber } from '../lol-format'
import { getMastery } from '../services/jogador-service'

export function MasteryTab({ puuid }: { puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getMastery(puuid), [puuid])
  const { data, loading } = useLoaded(loader)

  if (loading || !data) {
    return (
      <div className="grid min-h-40 place-items-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    )
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {data.map((mastery) => (
        <li key={mastery.championName} className="flex flex-col items-center gap-2 border bg-card px-2 py-4.5">
          <AppChampionIcon name={mastery.championName} size="xl" className="border border-highlight" />
          <span className="text-sm font-semibold">{mastery.championName}</span>
          <span className="text-xs text-highlight">{t('mastery.level', { level: mastery.level })}</span>
          <span className="text-xs text-muted-foreground">{t('mastery.points', { points: formatNumber(mastery.points) })}</span>
        </li>
      ))}
    </ul>
  )
}
