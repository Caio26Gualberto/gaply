import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, matchPath, useLocation } from 'react-router-dom'

import { useCan } from '../auth/use-can'
import { Tooltip, TooltipContent, TooltipTrigger } from '../components/ui/tooltip'
import { cn } from '../lib/utils'
import { navSections } from './nav-config'
import type { NavLeaf, NavSection } from './nav-config'

const itemClassName =
  'relative flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none'

const activeClassName = 'bg-primary/10 font-semibold text-primary hover:bg-primary/10'

function resolveActivePath(pathname: string): string | null {
  const leaves = navSections.flatMap((section) => section.items)

  const exact = leaves.find((leaf) => matchPath({ path: leaf.path, end: true }, pathname))
  if (exact) return exact.path

  const owner = leaves.find((leaf) =>
    leaf.subRoutes?.some((pattern) => matchPath({ path: pattern, end: true }, pathname)),
  )

  return owner?.path ?? null
}

type NavMenuProps = {
  collapsed: boolean
  onNavigate?: () => void
}

export function NavMenu({ collapsed, onNavigate }: NavMenuProps) {
  const { t } = useTranslation()
  const can = useCan()
  const location = useLocation()
  const [toggledSections, setToggledSections] = useState<Record<string, boolean>>({})

  const visibleSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => can(item.permission ?? section.permission)),
    }))
    .filter((section) => section.items.length > 0)

  const activePath = resolveActivePath(location.pathname)

  function isActive(item: NavLeaf) {
    return item.path === activePath
  }

  function renderLeaf(item: NavLeaf, nested: boolean) {
    const label = t(item.labelKey)
    const ItemIcon = item.icon
    const active = isActive(item)

    const link = (
      <Link
        to={item.path}
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        onClick={onNavigate}
        className={cn(
          itemClassName,
          collapsed && 'justify-center px-0',
          nested && 'py-1.5 pl-7',
          active && activeClassName,
        )}
      >
        {nested && active && (
          <span className="absolute inset-y-1.5 left-2 w-[3px] rounded-r-sm bg-brand-rail" aria-hidden="true" />
        )}
        <ItemIcon className={cn('shrink-0', nested ? 'size-[18px]' : 'size-5')} strokeWidth={1.6} />
        {!collapsed && <span className="truncate">{label}</span>}
      </Link>
    )

    if (!collapsed) return <div key={item.path}>{link}</div>

    return (
      <Tooltip key={item.path}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    )
  }

  function renderSection(section: NavSection) {
    if (section.standalone) {
      return section.items.map((item) => renderLeaf(item, false))
    }

    const SectionIcon = section.icon
    const opened = toggledSections[section.id] ?? section.items.some(isActive)

    return (
      <div key={section.id}>
        <button
          type="button"
          aria-expanded={opened}
          onClick={() => setToggledSections((current) => ({ ...current, [section.id]: !opened }))}
          className={itemClassName}
        >
          <SectionIcon className="size-5 shrink-0" strokeWidth={1.6} />
          <span className="flex-1 truncate text-left">{t(section.labelKey)}</span>
          <ChevronDown className={cn('size-4 transition-transform', opened && 'rotate-180')} />
        </button>
        {opened && (
          <div className="mt-1 grid gap-1">{section.items.map((item) => renderLeaf(item, true))}</div>
        )}
      </div>
    )
  }

  return (
    <nav className="grid gap-1" aria-label={t('nav.menu')}>
      {collapsed
        ? visibleSections.flatMap((section) => section.items.map((item) => renderLeaf(item, false)))
        : visibleSections.map(renderSection)}
    </nav>
  )
}
