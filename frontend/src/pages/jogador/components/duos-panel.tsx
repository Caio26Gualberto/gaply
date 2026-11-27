import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { dataDragonImage } from '../../../api/data-dragon'
import { AppGameImage } from '../../../components/app-game-image'
import type { Region } from '../../../components/app-riot-id-search'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { playerPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import { useLoaded } from '../hooks/use-loaded'
import { formatPercent, winRate } from '../lol-format'
import { getTeammates } from '../services/jogador-service'
import type { TeammateStatsDto } from '../services/jogador-service'
import { DuosSkeleton, panelTitleClass } from './panel-skeleton'

export function DuosPanel({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const loader = useCallback(() => getTeammates(region, puuid), [region, puuid])
  const { data } = useLoaded(loader)

  if (!data) return <DuosSkeleton />

  return (
    <section className="flex flex-col gap-3">
      <h2 className={panelTitleClass}>{t('duos.scope')}</h2>
      {data.length === 0 ? (
        <p className="border bg-card px-4 py-3.5 text-sm text-muted-foreground">{t('duos.empty')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {data.map((mate) => (
            <DuoCard key={mate.puuid} mate={mate} region={region} />
          ))}
        </ul>
      )}
    </section>
  )
}

function DuoCard({ mate, region }: { mate: TeammateStatsDto; region: Region }) {
  const { t } = useTranslation('jogador')
  const version = useDataDragonVersion()
  const losses = mate.games - mate.wins
  const rate = winRate(mate.wins, losses)
  const icon = version && mate.profileIconId > 0 ? dataDragonImage.profileIcon(version, mate.profileIconId) : null
  const initials = mate.gameName.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '?'

  return (
    <li className="flex min-w-0 flex-col gap-2.5 border bg-card px-4 py-3.5">
      <Link
        to={playerPath({ region, gameName: mate.gameName, tagLine: mate.tagLine })}
        className="group flex min-w-0 items-center gap-2.5 outline-none"
      >
        <AppGameImage src={icon} className="size-9 shrink-0 text-xs font-semibold text-muted-foreground" fallback={initials} />
        <span className="min-w-0 truncate font-semibold group-hover:text-primary group-focus-visible:text-primary">
          {mate.gameName} <span className="font-normal text-subtle-foreground">#{mate.tagLine}</span>
        </span>
      </Link>
      <span aria-hidden="true" className="flex h-1.5">
        <span className="bg-win" style={{ flexGrow: mate.wins }} />
        <span className="bg-loss" style={{ flexGrow: losses }} />
      </span>
      <span className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground tabular-nums">
        <span>
          <span className="text-win">{t('summary.wins', { count: mate.wins })}</span>{' '}
          <span className="text-loss">{t('summary.losses', { count: losses })}</span> ·{' '}
          {t('duos.games', { count: mate.games })}
        </span>
        <span className={cn('font-semibold', rate >= 0.5 ? 'text-win' : 'text-loss')}>{formatPercent(rate)}</span>
      </span>
    </li>
  )
}
