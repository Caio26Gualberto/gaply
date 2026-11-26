import { dataDragonImage } from '../../api/data-dragon'
import { useDataDragonVersion } from '../../hooks/use-data-dragon-version'
import { cn } from '../../lib/utils'
import { AppGameImage } from '../app-game-image'

const sizeClass = {
  xs: 'size-7 text-[10px]',
  sm: 'size-9 text-[11px]',
  md: 'size-11 text-xs',
  lg: 'size-13 text-[13px]',
  xl: 'size-16 text-sm',
} as const

type AppChampionIconProps = {
  name: string
  championKey: string
  size?: keyof typeof sizeClass
  level?: number
  levelSide?: 'left' | 'right'
  className?: string
}

function initials(name: string) {
  return name
    .replace(/[^\p{L}]/gu, '')
    .slice(0, 2)
    .toUpperCase()
}

export function AppChampionIcon({
  name,
  championKey,
  size = 'md',
  level,
  levelSide = 'right',
  className,
}: AppChampionIconProps) {
  const version = useDataDragonVersion()

  return (
    <span role="img" aria-label={name} title={name} className={cn('relative inline-block shrink-0 align-middle', sizeClass[size], className)}>
      <AppGameImage
        src={version ? dataDragonImage.champion(version, championKey) : null}
        zoom
        className="size-full font-semibold text-muted-foreground"
        fallback={initials(name)}
      />
      {level !== undefined && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute -bottom-1 min-w-5 border border-input bg-background px-0.5 text-center text-[10px] leading-4 text-foreground',
            levelSide === 'right' ? '-right-1' : '-left-1',
          )}
        >
          {level}
        </span>
      )}
    </span>
  )
}
