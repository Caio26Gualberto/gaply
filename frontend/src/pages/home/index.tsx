import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { AppIconButton } from '../../components/app-button'
import { AppChampionIcon } from '../../components/app-champion-icon'
import { AppRiotIdSearch, removeRecentSearch, useRecentSearches } from '../../components/app-riot-id-search'
import { playerPath } from '../../layout/site-routes'
import { GridWalkers } from './components/grid-walkers'
import { getFreeRotation } from './services/home-service'
import type { FreeRotationDto } from './services/home-service'

function RecentSearches() {
  const { t } = useTranslation(['home', 'common'])
  const recent = useRecentSearches()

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
                <span
                  aria-hidden="true"
                  className="grid size-11 shrink-0 place-items-center bg-accent font-semibold text-muted-foreground"
                >
                  {entry.gameName.slice(0, 2).toUpperCase()}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-semibold">
                    {entry.gameName}
                    <span className="font-normal text-subtle-foreground">#{entry.tagLine}</span>
                  </span>
                  <span className="text-[13px] text-muted-foreground">{t(`common:regions.${entry.region}.name`)}</span>
                </span>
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
