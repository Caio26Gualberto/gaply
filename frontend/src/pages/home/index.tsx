import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { dataDragonImage } from '../../api/data-dragon'
import { getPlayerSuggestions } from '../../api/player-suggestions'
import { AppIconButton } from '../../components/app-button'
import { AppChampionIcon } from '../../components/app-champion-icon'
import { AppGameImage } from '../../components/app-game-image'
import {
  AppRiotIdSearch,
  removeRecentSearch,
  updateRecentSearch,
  useRecentSearches,
} from '../../components/app-riot-id-search'
import { useDataDragonVersion } from '../../hooks/use-data-dragon-version'
import { playerPath } from '../../layout/site-routes'
import { GridWalkers } from './components/grid-walkers'
import { getFreeRotation } from './services/home-service'
import type { FreeRotationDto } from './services/home-service'

function RecentSearches() {
  const { t } = useTranslation(['home', 'common', 'jogador'])
  const recent = useRecentSearches()
  const version = useDataDragonVersion()
  const attempted = useRef(new Set<string>())

  useEffect(() => {
    for (const entry of recent) {
      const key = `${entry.region}/${entry.gameName}#${entry.tagLine}`.toLowerCase()
      if (entry.details || attempted.current.has(key)) continue
      attempted.current.add(key)
      getPlayerSuggestions(entry.region, `${entry.gameName}#${entry.tagLine}`)
        .then((found) => {
          const match = found.find(
            (item) =>
              item.gameName.toLowerCase() === entry.gameName.toLowerCase() &&
              item.tagLine.toLowerCase() === entry.tagLine.toLowerCase(),
          )
          if (!match) return
          updateRecentSearch({
            region: entry.region,
            gameName: match.gameName,
            tagLine: match.tagLine,
            details: {
              profileIconId: match.profileIconId,
              summonerLevel: match.summonerLevel,
              rank: match.rank ? { tier: match.rank.tier, division: match.rank.division } : null,
            },
          })
        })
        .catch(() => {})
    }
  }, [recent])

  return (
    <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
      <h2 className="font-display text-sm font-semibold tracking-[0.16em] text-muted-foreground uppercase">
        {t('home:recent.title')}
      </h2>
      {recent.length === 0 ? (
        <p className="border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t('home:recent.empty')}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {recent.map((entry) => (
            <li
              key={`${entry.region}/${entry.gameName}/${entry.tagLine}`}
              className="flex items-center gap-2 border bg-card pr-2 transition-colors hover:border-input motion-reduce:transition-none"
            >
              <Link
                to={playerPath(entry)}
                className="flex min-w-0 flex-1 items-center gap-3.5 py-3.5 pl-4 outline-none focus-visible:text-primary"
              >
                <AppGameImage
                  src={
                    version && entry.details && entry.details.profileIconId > 0
                      ? dataDragonImage.profileIcon(version, entry.details.profileIconId)
                      : null
                  }
                  className="size-11 shrink-0 font-semibold text-muted-foreground"
                  fallback={entry.gameName.slice(0, 2).toUpperCase()}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-semibold">
                    {entry.gameName}
                    <span className="font-normal text-subtle-foreground">#{entry.tagLine}</span>
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    {t(`common:regions.${entry.region}.name`)}
                    {entry.details && entry.details.summonerLevel > 0 && (
                      <> · {t('common:search.level', { level: entry.details.summonerLevel })}</>
                    )}
                  </span>
                </span>
                {entry.details?.rank && (
                  <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground">
                    <img src={`/ranked/${entry.details.rank.tier.toLowerCase()}.webp`} alt="" aria-hidden="true" className="size-8" />
                    <span className="hidden sm:inline">
                      {t(`jogador:tier.${entry.details.rank.tier}`)}
                      {entry.details.rank.division ? ` ${entry.details.rank.division}` : ''}
                    </span>
                  </span>
                )}
              </Link>
              <AppIconButton
                label={t('home:recent.remove', { riotId: `${entry.gameName}#${entry.tagLine}` })}
                onClick={() => removeRecentSearch(entry)}
              >
                <X className="size-4" />
              </AppIconButton>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function FreeRotation() {
  const { t } = useTranslation('home')
  const [champions, setChampions] = useState<FreeRotationDto['champions'] | null>(null)

  useEffect(() => {
    let cancelled = false
    getFreeRotation('br')
      .then((rotation) => {
        if (!cancelled) setChampions(rotation.champions)
      })
      .catch(() => {
        if (!cancelled) setChampions([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
      <h2 className="font-display text-sm font-semibold tracking-[0.16em] text-muted-foreground uppercase">
        {t('rotation.title')}
      </h2>
      <ul className="grid grid-cols-5 gap-2" aria-busy={champions === null}>
        {champions
          ? champions.map((champion) => (
              <li key={champion.championKey} className="flex min-w-0 flex-col items-center gap-1.5">
                <AppChampionIcon
                  name={champion.championName}
                  championKey={champion.championKey}
                  className="aspect-square size-auto w-full border border-input"
                />
                <span className="max-w-full truncate text-[11px] text-muted-foreground">{champion.championName}</span>
              </li>
            ))
          : Array.from({ length: 10 }, (_, index) => (
              <li key={index} className="flex min-w-0 flex-col items-center gap-1.5">
                <span className="aspect-square w-full animate-pulse bg-accent motion-reduce:animate-none" />
                <span className="h-[15px]" />
              </li>
            ))}
      </ul>
    </section>
  )
}

export function HomePage() {
  const { t } = useTranslation('home')

  return (
    <>
      <section className="relative border-b">
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
        <GridWalkers />
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-center gap-6 px-4 pt-20 pb-20 text-center sm:px-6 sm:pt-28 sm:pb-24">
          <span className="font-display text-[13px] font-semibold tracking-[0.2em] text-primary uppercase">
            {t('hero.kicker')}
          </span>
          <h1 className="max-w-[820px] text-[40px] leading-[1.05] sm:text-[64px]">{t('hero.title')}</h1>
          <p className="max-w-[560px] text-lg leading-normal text-muted-foreground">{t('hero.subtitle')}</p>
          <AppRiotIdSearch size="hero" className="mt-4 max-w-[720px]" />
        </div>
      </section>

      <div className="mx-auto flex max-w-[1200px] flex-wrap gap-8 px-4 py-14 sm:px-6">
        <RecentSearches />
        <FreeRotation />
      </div>
    </>
  )
}
