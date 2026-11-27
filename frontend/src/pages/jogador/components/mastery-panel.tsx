import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { AppChampionIcon } from '../../../components/app-champion-icon'
import type { Region } from '../../../components/app-riot-id-search'
import { useLoaded } from '../hooks/use-loaded'
import { formatCompact } from '../lol-format'
import { getMastery } from '../services/jogador-service'
import { MasterySkeleton } from './panel-skeleton'

export function MasteryPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getMastery(region, puuid), [region, puuid])
  const { data, failed } = useLoaded(loader)

  if (failed) return <p className="border bg-card px-4 py-6 text-center text-sm text-muted-foreground">{t('loadError.unavailable')}</p>
  if (!data) return <MasterySkeleton />
  if (data.length === 0) return <p className="border bg-card px-4 py-6 text-center text-sm text-muted-foreground">{t('mastery.empty')}</p>

  return (
    <ul aria-label={t('tabs.mastery')} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {data.map((mastery) => (
        <li key={mastery.championKey} className="flex items-center gap-3 border bg-card px-3 py-2">
          <AppChampionIcon name={mastery.championName} championKey={mastery.championKey} size="sm" className="border border-highlight" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{mastery.championName}</span>
            <span className="text-xs text-muted-foreground">
              <span className="text-highlight">{t('mastery.level', { level: mastery.level })}</span> ·{' '}
              {t('mastery.points', { points: formatCompact(mastery.points) })}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
