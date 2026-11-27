import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { dataDragonImage } from '../../../api/data-dragon'
import type { Region } from '../../../components/app-riot-id-search'
import { AppGameImage } from '../../../components/app-game-image'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { playerPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import type { RankingEntryDto } from '../services/ranking-service'

export function PlayerIcon({ entry, className }: { entry: RankingEntryDto; className?: string }) {
  const version = useDataDragonVersion()
  const src = version && entry.profileIconId > 0 ? dataDragonImage.profileIcon(version, entry.profileIconId) : null
  const initials = entry.gameName ? entry.gameName.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() : '?'
  return (
    <AppGameImage
      src={src}
      className={cn('size-7 text-[10px] font-semibold text-muted-foreground', className)}
      fallback={initials}
    />
  )
}

export function PlayerName({ entry, region, className }: { entry: RankingEntryDto; region: Region; className?: string }) {
  const { t } = useTranslation('ranking')
  if (!entry.gameName || !entry.tagLine)
    return <span className={cn('min-w-0 truncate text-subtle-foreground italic', className)}>{t('pendingName')}</span>

  return (
    <Link
      to={playerPath({ region, gameName: entry.gameName, tagLine: entry.tagLine })}
      className={cn('min-w-0 truncate font-semibold text-foreground outline-none hover:text-primary focus-visible:text-primary', className)}
    >
      {entry.gameName} <span className="font-normal text-subtle-foreground">#{entry.tagLine}</span>
    </Link>
  )
}

export function WinLoss({ entry }: { entry: RankingEntryDto }) {
  const { t } = useTranslation('jogador')
  return (
    <span className="text-xs whitespace-nowrap tabular-nums">
      <span className="text-win">{t('summary.wins', { count: entry.wins })}</span>{' '}
      <span className="text-loss">{t('summary.losses', { count: entry.losses })}</span>
    </span>
  )
}
