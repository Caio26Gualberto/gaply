import { Loader2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { isRegion } from '../../components/app-riot-id-search'
import type { Region } from '../../components/app-riot-id-search'
import { homePath, liveGamePath } from '../../layout/site-routes'
import { ChampionsPanel } from './components/champions-panel'
import { CubeSwitcher } from './components/cube-switcher'
import { LiveBadge } from './components/live-badge'
import { MasteryPanel } from './components/mastery-panel'
import { MatchHistory } from './components/match-history'
import { ProfileHeader } from './components/profile-header'
import { SummaryPanel } from './components/summary-panel'
import { TabBar } from './components/tab-bar'
import { tabPanelProps } from './components/tab-ids'
import { useLoaded } from './hooks/use-loaded'
import { getPlayerProfile } from './services/jogador-service'

type ProfileTab = 'matches' | 'champions' | 'mastery'

const idPrefix = 'profile'

export function JogadorPage() {
  const params = useParams()
  const region = isRegion(params.region) ? params.region : null
  const gameName = params.gameName ?? ''
  const tagLine = params.tagLine ?? ''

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
  const { t } = useTranslation('jogador')
  const [tab, setTab] = useState<ProfileTab>('matches')

  const loader = useCallback(
    () => (region ? getPlayerProfile({ region, gameName, tagLine }) : Promise.reject(new Error('region'))),
    [region, gameName, tagLine],
  )
  const { data: profile, loading, failed, reload } = useLoaded(loader)

  if (loading && !profile) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-muted-foreground" aria-busy="true">
        <Loader2 className="size-7 animate-spin" />
      </div>
    )
  }

  if (failed || !profile || !region) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-[640px] flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="text-3xl">{t('notFound.title')}</h1>
        <p className="text-muted-foreground">{t('notFound.description', { riotId: `${gameName}#${tagLine}` })}</p>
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
          <ProfileHeader profile={profile} refreshing={loading} onRefresh={reload} />
          <TabBar
            label={t('tabs.label')}
            idPrefix={idPrefix}
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'matches', label: t('tabs.matches') },
              { value: 'champions', label: t('tabs.champions') },
              { value: 'mastery', label: t('tabs.mastery') },
            ]}
            trailing={
              profile.inGameSince && (
                <LiveBadge
                  to={liveGamePath({ region, gameName: profile.gameName, tagLine: profile.tagLine })}
                  since={profile.inGameSince}
                />
              )
            }
          />
        </div>
      </section>

      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-4 pt-7 pb-16 sm:px-6">
        <div {...tabPanelProps(idPrefix, tab)}>
          <CubeSwitcher
            activeKey={tab}
            className="lg:min-h-[134px]"
            render={(key) => {
              if (key === 'champions') return <ChampionsPanel puuid={profile.puuid} />
              if (key === 'mastery') return <MasteryPanel puuid={profile.puuid} />
              return <SummaryPanel puuid={profile.puuid} />
            }}
          />
        </div>
        <MatchHistory puuid={profile.puuid} />
      </div>
    </>
  )
}
