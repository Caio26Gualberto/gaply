import { Activity, Languages, Moon, Sun, Trophy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation } from 'react-router-dom'

import { AppIconButton } from '../components/app-button'
import { AppRiotIdSearch, defaultRegion, isRegion } from '../components/app-riot-id-search'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { changeLanguage, currentLanguage, languages } from '../i18n'
import type { Language } from '../i18n'
import { useColorScheme } from '../theme/color-scheme'
import { ServerAlertBanner } from './server-alert-banner'
import { homePath, rankingPath, serverStatusPath, serverStatusRoot } from './site-routes'

function SiteBrand() {
  const { t } = useTranslation()
  return (
    <Link to={homePath} className="flex items-center gap-2.5 text-foreground outline-none focus-visible:text-primary">
      <span
        className="grid size-8 place-items-center bg-primary font-display text-lg font-bold text-primary-foreground clip-corner"
        aria-hidden="true"
      >
        G
      </span>
      <span className="font-display text-[22px] font-bold tracking-[0.06em] uppercase">{t('appName')}</span>
    </Link>
  )
}

function LanguageMenu() {
  const { t, i18n } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <AppIconButton label={t('language.label')}>
          <Languages className="size-[18px]" />
        </AppIconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={i18n.language || currentLanguage()}
          onValueChange={(next) => changeLanguage(next as Language)}
        >
          {languages.map((language) => (
            <DropdownMenuRadioItem key={language} value={language}>
              {t(`language.${language}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ThemeToggle() {
  const { t } = useTranslation()
  const { resolvedColorScheme, setColorScheme } = useColorScheme()
  const dark = resolvedColorScheme === 'dark'
  return (
    <AppIconButton
      label={dark ? t('theme.switchToLight') : t('theme.switchToDark')}
      onClick={() => setColorScheme(dark ? 'light' : 'dark')}
    >
      {dark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </AppIconButton>
  )
}

export function SiteShell() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const onHome = pathname === homePath
  const regionInPath = pathname.split('/')[2]
  const onStatus = pathname.startsWith(serverStatusRoot)
  const statusRegion = isRegion(regionInPath) ? regionInPath : defaultRegion

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-header">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <SiteBrand />
          {!onHome && (
            <AppRiotIdSearch
              key={pathname}
              initialRegion={isRegion(regionInPath) ? regionInPath : undefined}
              className="order-last basis-full sm:order-none sm:max-w-[480px] sm:flex-1 sm:basis-auto"
            />
          )}
          <div className="ml-auto flex items-center gap-1">
            <Link
              to={rankingPath(statusRegion)}
              className="inline-flex h-9 items-center gap-1.5 px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:text-primary"
            >
              <Trophy aria-hidden="true" className="size-4" />
              {t('site.ranking')}
            </Link>
            <Link
              to={serverStatusPath(statusRegion)}
              className="inline-flex h-9 items-center gap-1.5 px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:text-primary"
            >
              <Activity aria-hidden="true" className="size-4" />
              {t('site.status')}
            </Link>
            <LanguageMenu />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {!onStatus && <ServerAlertBanner region={statusRegion} />}

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t">
        <p className="mx-auto max-w-[1240px] px-4 py-6 text-xs leading-relaxed text-subtle-foreground sm:px-6">
          {t('site.legal')}
        </p>
      </footer>
    </div>
  )
}
