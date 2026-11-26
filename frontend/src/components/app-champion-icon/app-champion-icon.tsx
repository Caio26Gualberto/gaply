import { cn } from '../../lib/utils'

const sizeClass = {
  xs: 'size-7 text-[10px]',
  sm: 'size-9 text-[11px]',
  md: 'size-11 text-xs',
  lg: 'size-13 text-[13px]',
  xl: 'size-16 text-sm',
} as const

type AppChampionIconProps = {
  name: string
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

export function AppChampionIcon({ name, size = 'md', level, levelSide = 'right', className }: AppChampionIconProps) {
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={cn(
        'relative grid shrink-0 place-items-center bg-accent font-semibold text-muted-foreground',
        sizeClass[size],
        className,
      )}
    >
      <span aria-hidden="true">{initials(name)}</span>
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
