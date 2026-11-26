import { ChevronRight, Languages, LogOut, Monitor, Moon, Palette, Sun, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/use-auth'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'
import { changeLanguage, currentLanguage, languages } from '../i18n'
import type { Language } from '../i18n'
import { cn } from '../lib/utils'
import { useColorScheme } from '../theme/color-scheme'
import type { ColorScheme } from '../theme/color-scheme'

const schemeOptions = [
  { value: 'light', labelKey: 'theme.light', icon: Sun },
  { value: 'dark', labelKey: 'theme.dark', icon: Moon },
  { value: 'auto', labelKey: 'theme.system', icon: Monitor },
] as const

type UserMenuProps = {
  collapsed: boolean
}

export function UserMenu({ collapsed }: UserMenuProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, role, logout } = useAuth()
  const { colorScheme, setColorScheme } = useColorScheme()

  const name = user?.name ?? ''
  const initials = (name || '?').trim().charAt(0).toUpperCase()
  const roleLabel = t(`roles.${role}`, { defaultValue: role ?? '' })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('userMenu.open', { name })}
          title={collapsed ? name : undefined}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md border border-transparent p-2 text-left outline-none transition-colors motion-reduce:transition-none',
            'hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:border-border data-[state=open]:bg-accent',
            collapsed && 'justify-center px-0',
          )}
        >
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-on-brand"
            aria-hidden="true"
          >
            {initials}
          </span>

          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight font-semibold">{name}</span>
                <span className="block truncate text-xs leading-tight text-muted-foreground">{roleLabel}</span>
              </span>
              <ChevronRight className="size-4 shrink-0" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side={collapsed ? 'right' : 'top'}
        align={collapsed ? 'end' : 'center'}
        sideOffset={8}
        className={cn(collapsed ? 'w-56' : 'w-(--radix-dropdown-menu-trigger-width)')}
      >
        <DropdownMenuItem onSelect={() => void navigate('/perfil')}>
          <User />
          {t('userMenu.profile')}
        </DropdownMenuItem>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Palette />
            {t('theme.label')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={colorScheme}
              onValueChange={(value) => setColorScheme(value as ColorScheme)}
            >
              {schemeOptions.map((option) => {
                const OptionIcon = option.icon

                return (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    <OptionIcon />
                    {t(option.labelKey)}
                  </DropdownMenuRadioItem>
                )
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Languages />
            {t('language.label')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={currentLanguage()}
              onValueChange={(value) => changeLanguage(value as Language)}
            >
              {languages.map((language) => (
                <DropdownMenuRadioItem key={language} value={language}>
                  {t(`language.${language}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant="destructive" onSelect={() => void logout()}>
          <LogOut />
          {t('actions.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
