import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'

import { AppIconButton } from '../components/app-button'
import { Sheet, SheetContent, SheetTitle } from '../components/ui/sheet'
import { cn } from '../lib/utils'
import { NavMenu } from './nav-menu'
import { useNavbarCollapsed } from './use-navbar-collapsed'
import { UserMenu } from './user-menu'

type SidebarProps = {
  railMode: boolean
  onNavigate?: () => void
  onToggleCollapsed?: () => void
}

function BrandMark() {
  return (
    <span
      className="grid size-7 shrink-0 place-items-center rounded-md bg-brand-gradient text-sm font-extrabold text-on-brand"
      aria-hidden="true"
    >
      G
    </span>
  )
}

function Sidebar({ railMode, onNavigate, onToggleCollapsed }: SidebarProps) {
  const { t } = useTranslation()

  const CollapseIcon = railMode ? PanelLeftOpen : PanelLeftClose

  const collapseButton = onToggleCollapsed && (
    <AppIconButton
      label={railMode ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
      tooltipSide="right"
      onClick={onToggleCollapsed}
      aria-expanded={!railMode}
    >
      <CollapseIcon className="size-[18px]" strokeWidth={1.6} />
    </AppIconButton>
  )

  return (
    <div className="flex h-full flex-col p-3">
      <div
        className={cn(
          'mb-3 flex items-center gap-2 border-b pb-3',
          railMode ? 'flex-col' : 'justify-between',
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <BrandMark />
          {!railMode && <span className="truncate text-base font-extrabold">{t('appName')}</span>}
        </div>
        {collapseButton}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <NavMenu collapsed={railMode} onNavigate={onNavigate} />
      </div>

      <div className="mt-3 border-t pt-3">
        <UserMenu collapsed={railMode} />
      </div>
    </div>
  )
}

export function AppShell() {
  const { t } = useTranslation()
  const [mobileOpened, setMobileOpened] = useState(false)
  const { collapsed, toggle: toggleCollapsed } = useNavbarCollapsed()

  return (
    <div className="min-h-screen">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r bg-card transition-[width] duration-150 motion-reduce:transition-none sm:block',
          collapsed ? 'w-18' : 'w-65',
        )}
      >
        <Sidebar railMode={collapsed} onToggleCollapsed={toggleCollapsed} />
      </aside>

      <Sheet open={mobileOpened} onOpenChange={setMobileOpened}>
        <SheetContent
          side="left"
          showCloseButton={false}
          aria-describedby={undefined}
          className="w-65 gap-0 bg-card p-0"
        >
          <SheetTitle className="sr-only">{t('nav.menu')}</SheetTitle>
          <Sidebar railMode={false} onNavigate={() => setMobileOpened(false)} />
        </SheetContent>
      </Sheet>

      <div
        className={cn(
          'transition-[padding] duration-150 motion-reduce:transition-none',
          collapsed ? 'sm:pl-18' : 'sm:pl-65',
        )}
      >
        <header className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b bg-card px-4">
          <AppIconButton
            label={t('nav.toggleSidebar')}
            tooltipSide="bottom"
            className="sm:hidden"
            aria-expanded={mobileOpened}
            onClick={() => setMobileOpened(true)}
          >
            <Menu className="size-5" />
          </AppIconButton>
        </header>

        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
