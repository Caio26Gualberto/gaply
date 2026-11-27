import { RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { dataDragonImage } from '../../../api/data-dragon'
import { AppButton } from '../../../components/app-button'
import { AppGameImage } from '../../../components/app-game-image'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { formatRelative } from '../lol-format'
import type { PlayerProfileDto } from '../services/jogador-service'
import { RankCard } from './rank-card'

type ProfileHeaderProps = {
  profile: PlayerProfileDto
  refreshing: boolean
  notice: string | null
  onRefresh: () => void
}

export function ProfileHeader({ profile, refreshing, notice, onRefresh }: ProfileHeaderProps) {
  const { t } = useTranslation(['jogador', 'common'])
  const version = useDataDragonVersion()

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0">
        <span className="block size-24 bg-primary p-0.5 clip-corner">
          <AppGameImage
            src={version ? dataDragonImage.profileIcon(version, profile.profileIconId) : null}
            className="size-full font-display text-[26px] font-bold text-muted-foreground clip-corner"
            fallback={profile.gameName.slice(0, 2).toUpperCase()}
          />
        </span>
        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 border border-input bg-background px-2 font-display text-[13px] font-semibold">
          <span className="sr-only">{t('jogador:level')} </span>
          {profile.summonerLevel}
        </span>
      </div>

      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1.5">
        <h1 className="text-[40px] break-words">
          {profile.gameName} <span className="font-medium text-subtle-foreground">#{profile.tagLine}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span>
            {t(`common:regions.${profile.region}.name`)} ·{' '}
            {t('jogador:updated', { when: formatRelative(profile.updatedAt) })}
          </span>
          <AppButton intent="neutral" size="sm" loading={refreshing} onClick={onRefresh}>
            {!refreshing && <RefreshCw aria-hidden="true" />}
            {t('jogador:refresh')}
          </AppButton>
          {notice && (
            <span role="status" className="text-xs text-muted-foreground">
              {notice}
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full flex-wrap gap-3 lg:w-auto">
        <RankCard queue="RANKED_SOLO_5x5" rank={profile.ranks.find((rank) => rank.queue === 'RANKED_SOLO_5x5')} />
        <RankCard queue="RANKED_FLEX_SR" rank={profile.ranks.find((rank) => rank.queue === 'RANKED_FLEX_SR')} />
      </div>
    </div>
  )
}
