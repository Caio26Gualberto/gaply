import { ChevronDown, Search } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { playerPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { addRecentSearch } from './recent-searches'
import { defaultRegion, isRegion, parseRiotId, regions } from './regions'
import type { Region } from './regions'

type AppRiotIdSearchProps = {
  size?: 'compact' | 'hero'
  initialRegion?: Region
  className?: string
}

export function AppRiotIdSearch({ size = 'compact', initialRegion = defaultRegion, className }: AppRiotIdSearchProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const inputId = useId()
  const errorId = useId()
  const [region, setRegion] = useState<Region>(initialRegion)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  const hero = size === 'hero'

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const riotId = parseRiotId(value)
    if (!riotId) {
      setError(true)
      return
    }
    setError(false)
    setValue('')
    addRecentSearch({ region, ...riotId })
    void navigate(playerPath({ region, ...riotId }))
  }

  return (
    <form noValidate onSubmit={submit} className={cn('flex w-full flex-col gap-2', className)}>
      <div
        className={cn(
          'flex w-full border bg-card transition-shadow focus-within:border-primary',
          error ? 'border-destructive' : 'border-input',
          hero && 'shadow-[0_0_0_4px] shadow-primary/10',
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('search.regionLabel', { region: t(`regions.${region}.short`) })}
            className={cn(
              'flex shrink-0 items-center gap-1.5 border-r border-input bg-secondary font-display font-semibold outline-none hover:bg-accent focus-visible:bg-accent',
              hero ? 'min-h-15 px-5 text-base' : 'min-h-11 px-3 text-sm',
            )}
          >
            {t(`regions.${region}.short`)}
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
            <DropdownMenuRadioGroup value={region} onValueChange={(next) => isRegion(next) && setRegion(next)}>
              {regions.map((item) => (
                <DropdownMenuRadioItem key={item} value={item}>
                  <span className="w-12 font-display font-semibold">{t(`regions.${item}.short`)}</span>
                  <span className="text-muted-foreground">{t(`regions.${item}.name`)}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <label htmlFor={inputId} className="sr-only">
          {t('search.label')}
        </label>
        <input
          id={inputId}
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(false)
          }}
          placeholder={t('search.placeholder')}
          aria-invalid={error || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle-foreground',
            hero ? 'px-5 text-lg' : 'px-3.5 text-[15px]',
          )}
        />

        {hero ? (
          <button
            type="submit"
            className="flex shrink-0 items-center gap-2 bg-primary px-7 font-display text-base font-bold tracking-[0.08em] text-primary-foreground uppercase outline-none hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Search className="size-[18px]" strokeWidth={2.5} aria-hidden="true" />
            {t('search.submit')}
          </button>
        ) : (
          <button
            type="submit"
            aria-label={t('search.submit')}
            className="grid w-12 shrink-0 place-items-center text-muted-foreground outline-none hover:text-foreground focus-visible:text-primary"
          >
            <Search className="size-[18px]" strokeWidth={2.25} aria-hidden="true" />
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-left text-sm text-destructive">
          {t('search.invalid')}
        </p>
      )}
    </form>
  )
}
