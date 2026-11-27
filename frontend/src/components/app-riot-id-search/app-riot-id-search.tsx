import { ChevronDown, Search } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { getPlayerSuggestions } from '../../api/player-suggestions'
import type { PlayerSuggestionDto } from '../../api/player-suggestions'
import { playerPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { PlayerSuggestions } from './player-suggestions'
import { addRecentSearch } from './recent-searches'
import { defaultRegion, isRegion, parseRiotId, regions } from './regions'
import type { Region } from './regions'

const suggestDelayMs = 250
const suggestMinLength = 2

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
  const listId = useId()
  const [region, setRegion] = useState<Region>(initialRegion)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [suggestions, setSuggestions] = useState<PlayerSuggestionDto[]>([])
  const [activeIndex, setActiveIndex] = useState(-1)
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const request = useRef(0)

  const hero = size === 'hero'

  const optionId = (index: number) => `${listId}-option-${index}`

  const closeSuggestions = () => {
    window.clearTimeout(timer.current)
    request.current += 1
    setOpen(false)
    setActiveIndex(-1)
  }

  const requestSuggestions = (text: string, forRegion: Region) => {
    window.clearTimeout(timer.current)
    const name = text.split('#')[0].trim()
    if (name.length < suggestMinLength) {
      request.current += 1
      setSuggestions([])
      setOpen(false)
      return
    }
    timer.current = window.setTimeout(() => {
      const current = ++request.current
      getPlayerSuggestions(forRegion, text.trim())
        .then((found) => {
          if (current !== request.current) return
          setSuggestions(found)
          setActiveIndex(-1)
          setOpen(found.length > 0)
        })
        .catch(() => {
          if (current === request.current) setOpen(false)
        })
    }, suggestDelayMs)
  }

  const goTo = (gameName: string, tagLine: string) => {
    closeSuggestions()
    setError(false)
    setValue('')
    addRecentSearch({ region, gameName, tagLine })
    void navigate(playerPath({ region, gameName, tagLine }))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => (current <= 0 ? suggestions.length - 1 : current - 1))
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault()
      const picked = suggestions[activeIndex]
      goTo(picked.gameName, picked.tagLine)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeSuggestions()
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const riotId = parseRiotId(value)
    if (!riotId) {
      setError(true)
      return
    }
    goTo(riotId.gameName, riotId.tagLine)
  }

  return (
    <form noValidate onSubmit={submit} className={cn('flex w-full flex-col gap-2', className)}>
      <div
        className={cn(
          'relative flex w-full border bg-card transition-shadow focus-within:border-primary',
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
            <DropdownMenuRadioGroup
              value={region}
              onValueChange={(next) => {
                if (!isRegion(next)) return
                setRegion(next)
                requestSuggestions(value, next)
              }}
            >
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
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(false)
            requestSuggestions(event.target.value, region)
          }}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length > 0 && value.trim().length >= suggestMinLength && setOpen(true)}
          onBlur={() => setOpen(false)}
          placeholder={t('search.placeholder')}
          aria-invalid={error || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle-foreground',
            hero ? 'px-5 text-lg' : 'px-3.5 text-[15px]',
          )}
        />

        {open && (
          <PlayerSuggestions
            id={listId}
            optionId={optionId}
            suggestions={suggestions}
            activeIndex={activeIndex}
            onHover={setActiveIndex}
            onPick={(picked) => goTo(picked.gameName, picked.tagLine)}
          />
        )}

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
