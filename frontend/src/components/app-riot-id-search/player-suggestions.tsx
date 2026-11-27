import { useTranslation } from 'react-i18next'

import { dataDragonImage } from '../../api/data-dragon'
import type { PlayerSuggestionDto } from '../../api/player-suggestions'
import { useDataDragonVersion } from '../../hooks/use-data-dragon-version'
import { cn } from '../../lib/utils'
import { AppGameImage } from '../app-game-image'

type PlayerSuggestionsProps = {
  id: string
  optionId: (index: number) => string
  suggestions: PlayerSuggestionDto[]
  activeIndex: number
  onHover: (index: number) => void
  onPick: (suggestion: PlayerSuggestionDto) => void
}

export function PlayerSuggestions({ id, optionId, suggestions, activeIndex, onHover, onPick }: PlayerSuggestionsProps) {
  const { t } = useTranslation(['common', 'jogador'])
  const version = useDataDragonVersion()

  return (
    <ul
      id={id}
      role="listbox"
      aria-label={t('search.suggestions')}
      className="absolute inset-x-0 top-full z-40 mt-1 max-h-96 overflow-y-auto border border-input bg-card py-1 shadow-lg animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none"
    >
      {suggestions.map((suggestion, index) => {
        const active = index === activeIndex
        const rank = suggestion.rank
        return (
          <li
            key={`${suggestion.gameName}#${suggestion.tagLine}`}
            id={optionId(index)}
            role="option"
            aria-selected={active}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(index)}
            onClick={() => onPick(suggestion)}
            className={cn(
              'flex cursor-pointer items-center gap-3 border-l-2 px-3 py-2 text-left',
              active ? 'border-primary bg-secondary' : 'border-transparent',
            )}
          >
            <AppGameImage
              src={version && suggestion.profileIconId > 0 ? dataDragonImage.profileIcon(version, suggestion.profileIconId) : null}
              className="size-9 shrink-0 text-[11px] font-semibold text-muted-foreground"
              fallback={suggestion.gameName.slice(0, 2).toUpperCase()}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold text-foreground">
                {suggestion.gameName}
                <span className="font-normal text-subtle-foreground">#{suggestion.tagLine}</span>
              </span>
              {suggestion.summonerLevel > 0 && (
                <span className="text-xs text-muted-foreground">{t('search.level', { level: suggestion.summonerLevel })}</span>
              )}
            </span>
            {rank && (
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                <img src={`/ranked/${rank.tier.toLowerCase()}.webp`} alt="" aria-hidden="true" className="size-6" />
                {t(`jogador:tier.${rank.tier}`)}
                {rank.division ? ` ${rank.division}` : ''}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
