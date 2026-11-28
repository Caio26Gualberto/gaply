import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { ApiCodes } from '../../api/api-codes'
import { ApiError, retryAfterSeconds } from '../../api/types'
import { AppButton } from '../../components/app-button'
import { isRegion, updateRecentSearch } from '../../components/app-riot-id-search'
import type { Region } from '../../components/app-riot-id-search'
import { homePath, liveGamePath, parsePlayerSlug } from '../../layout/site-routes'
import { ChampionsPanel } from './components/champions-panel'
import { CubeSwitcher } from './components/cube-switcher'
import { DuosPanel } from './components/duos-panel'
import { RankHistoryPanel } from './components/rank-history-panel'
import { LiveBadge } from './components/live-badge'
import { MasteryPanel } from './components/mastery-panel'
import { MatchHistory } from './components/match-history'
import { ProfileHeader } from './components/profile-header'
import { SummaryPanel } from './components/summary-panel'
import { TabBar } from './components/tab-bar'
import { tabPanelProps } from './components/tab-ids'
import { useLoaded } from './hooks/use-loaded'
import { getLiveStatus } from '../ao-vivo/services/ao-vivo-service'
import { forgetRecent, getPlayerProfile, refreshPlayer } from './services/jogador-service'
import type { PlayerProfileDto } from './services/jogador-service'

type ProfileTab = 'matches' | 'champions' | 'mastery' | 'duos' | 'elo'

const idPrefix = 'profile'

export function JogadorPage() {
  const params = useParams()
  const region = isRegion(params.region) ? params.region : null
  const { gameName, tagLine } = parsePlayerSlug(params.riotId)

  return (
    <PlayerView
      key={`${params.region}/${gameName}/${tagLine}`}
      region={region}
      gameName={gameName}
      tagLine={tagLine}
    />
  )
}

type PlayerViewProps = {
  region: Region | null
  gameName: string
  tagLine: string
}

function PlayerView({ region, gameName, tagLine }: PlayerViewProps) {
  const { t } = useTranslation(['jogador', 'common'])
  const [tab, setTab] = useState<ProfileTab>('matches')

  const loader = useCallback(
    () => (region ? getPlayerProfile({ region, gameName, tagLine }) : Promise.reject(new Error('region'))),
    [region, gameName, tagLine],
  )
  const { data: loaded, loading, failed, error, reload } = useLoaded(loader)
  const [refreshed, setRefreshed] = useState<PlayerProfileDto | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null)
  const profile = refreshed ?? loaded

  useEffect(() => {
    if (!profile || !region) return
    const solo = profile.ranks.find((rank) => rank.queue === 'RANKED_SOLO_5x5')
    updateRecentSearch({
      region,
      gameName: profile.gameName,
      tagLine: profile.tagLine,
      details: {
        profileIconId: profile.profileIconId,
        summonerLevel: profile.summonerLevel,
        rank: solo ? { tier: solo.tier, division: solo.division } : null,
      },
    })
  }, [profile, region])
  const liveLoader = useCallback(
    () => (region && profile ? getLiveStatus(region, profile.puuid) : Promise.resolve(null)),
    [region, profile],
  )
  const { data: liveStatus } = useLoaded(liveLoader)
  const liveGame = liveStatus?.game ?? null

  const refresh = useCallback(() => {
    if (!region || !profile) return
    setRefreshing(true)
    setRefreshNotice(null)
    refreshPlayer(region, profile.puuid)
      .then((updated) => {
        forgetRecent(region, updated.puuid)
        setRefreshed(updated)
      })
      .catch((caught: unknown) => {
        const seconds = retryAfterSeconds(caught)
        const code = caught instanceof ApiError ? caught.code : null
        if (code === ApiCodes.playerRefreshCooldown && seconds) setRefreshNotice(t('refreshNotice.cooldown', { seconds }))
        else if (code === ApiCodes.riotBusy && seconds) setRefreshNotice(t('refreshNotice.busy', { seconds }))
        else setRefreshNotice(t('refreshNotice.failed'))
      })
      .finally(() => setRefreshing(false))
  }, [region, profile, t])

  if (loading && !profile) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-muted-foreground" aria-busy="true">
        <Loader2 className="size-7 animate-spin" />
      </div>
    )
  }

  if (failed || !profile || !region) {
    const code = error instanceof ApiError ? error.code : null
    const riotId = `${gameName}#${tagLine}`
    const transient = code === ApiCodes.riotBusy || code === ApiCodes.riotUnavailable
      || code === ApiCodes.riotKeyRejected || code === ApiCodes.networkError || code === ApiCodes.unknownError
    const seconds = retryAfterSeconds(error)

    return (
      <div className="mx-auto flex min-h-[50vh] max-w-[640px] flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-3xl">{transient ? t('loadError.title') : t('notFound.title')}</h1>
        <p className="text-muted-foreground">
          {code === ApiCodes.riotBusy && seconds
            ? t('loadError.busy', { seconds })
            : transient
              ? t('loadError.unavailable')
              : code === ApiCodes.playerNotInRegion && region
                ? t('notFound.notInRegion', { riotId, region: t(`common:regions.${region}.name`) })
                : t('notFound.description', { riotId })}
        </p>
        {transient && (
          <AppButton intent="neutral" size="sm" onClick={reload}>
            {t('loadError.retry')}
          </AppButton>
        )}
        <Link to={homePath} className="text-primary hover:underline">
          {t('notFound.back')}
        </Link>
      </div>
    )
  }

  return (
    <>
      <section className="relative overflow-hidden bg-header">
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
        <div className="relative mx-auto flex max-w-[1240px] flex-col gap-8 px-4 pt-10 sm:px-6">
          <ProfileHeader profile={profile} refreshing={refreshing} notice={refreshNotice} onRefresh={refresh} />
          <TabBar
            label={t('tabs.label')}
            idPrefix={idPrefix}
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'matches', label: t('tabs.matches') },
              { value: 'champions', label: t('tabs.champions') },
              { value: 'mastery', label: t('tabs.mastery') },
              { value: 'duos', label: t('tabs.duos') },
              { value: 'elo', label: t('tabs.elo') },
            ]}
            trailing={
              liveGame && (
                <LiveBadge
                  to={liveGamePath({ region, gameName: profile.gameName, tagLine: profile.tagLine })}
                  since={liveGame.gameStartTime}
                />
              )
            }
          />
        </div>
      </section>

      <div key={profile.updatedAt} className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 pt-7 pb-16 sm:px-6">
        <div {...tabPanelProps(idPrefix, tab)}>
          <CubeSwitcher
            activeKey={tab}
            className="lg:min-h-[134px]"
            render={(key) => {
              if (key === 'champions') return <ChampionsPanel region={region} puuid={profile.puuid} />
              if (key === 'mastery') return <MasteryPanel region={region} puuid={profile.puuid} />
              if (key === 'duos') return <DuosPanel region={region} puuid={profile.puuid} />
              if (key === 'elo') return <RankHistoryPanel region={region} puuid={profile.puuid} />
              return <SummaryPanel region={region} puuid={profile.puuid} />
            }}
          />
        </div>
        <MatchHistory region={region} puuid={profile.puuid} />
      </div>
    </>
  )
}
