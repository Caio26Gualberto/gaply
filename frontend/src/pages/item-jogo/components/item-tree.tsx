import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { dataDragonImage } from '../../../api/data-dragon'
import { AppGameImage } from '../../../components/app-game-image'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { itemPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import { formatNumber } from '../../jogador/lol-format'
import type { ItemDetailDto, ItemPartDto } from '../services/item-service'

const iconSize = ['size-14', 'size-11', 'size-8'] as const
const segmentClass = ['bg-tier-diamond', 'bg-tier-master', 'bg-tier-platinum', 'bg-tier-emerald', 'bg-tier-bronze']

export function ItemTree({ item, parts }: { item: ItemDetailDto; parts: ItemPartDto[] }) {
  return (
    <div className="flex flex-col items-center overflow-x-auto pb-1">
      <ItemNode id={item.id} name={item.name} gold={item.gold} depth={0} />
      <Branches parts={parts} depth={1} />
    </div>
  )
}

function Branches({ parts, depth }: { parts: ItemPartDto[]; depth: number }) {
  if (parts.length === 0) return null
  return (
    <>
      <span aria-hidden="true" className="h-3 w-px bg-input" />
      <ul className="flex justify-center">
        {parts.map((part, index) => (
          <li key={`${part.id}-${index}`} className={cn('relative flex flex-col items-center pt-3', depth === 1 ? 'px-3' : 'px-1.5')}>
            {parts.length > 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 h-px bg-input',
                  index === 0 ? 'left-1/2' : 'left-0',
                  index === parts.length - 1 ? 'right-1/2' : 'right-0',
                )}
              />
            )}
            <span aria-hidden="true" className="absolute top-0 left-1/2 h-3 w-px bg-input" />
            <ItemNode id={part.id} name={part.name} gold={part.gold} depth={depth} link />
            <Branches parts={part.parts} depth={depth + 1} />
          </li>
        ))}
      </ul>
    </>
  )
}

function ItemNode({ id, name, gold, depth, link }: { id: number; name: string; gold: number; depth: number; link?: boolean }) {
  const version = useDataDragonVersion()
  const content = (
    <>
      <AppGameImage
        src={version ? dataDragonImage.item(version, id) : null}
        className={cn(iconSize[Math.min(depth, iconSize.length - 1)], depth === 0 && 'ring-2 ring-highlight')}
      />
      <span className={cn('line-clamp-2 max-w-24 text-center leading-tight', depth === 0 ? 'text-sm font-semibold' : 'text-xs')}>
        {name}
      </span>
      <Gold value={gold} small={depth > 1} />
    </>
  )
  if (!link) return <span className="flex flex-col items-center gap-1">{content}</span>
  return (
    <Link
      to={itemPath(id)}
      className="group flex flex-col items-center gap-1 outline-none hover:text-primary focus-visible:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {content}
    </Link>
  )
}

export function Gold({ value, small, className }: { value: number; small?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-display font-bold text-highlight tabular-nums',
        small ? 'text-[11px]' : 'text-sm',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('rotate-45 bg-highlight', small ? 'size-1.5' : 'size-2')} />
      {formatNumber(value)}
    </span>
  )
}

export function GoldBar({ item, parts }: { item: ItemDetailDto; parts: ItemPartDto[] }) {
  const { t } = useTranslation('item-jogo')
  const segments = [
    ...parts.map((part, index) => ({ key: `${part.id}-${index}`, label: part.name, gold: part.gold, className: segmentClass[index % segmentClass.length] })),
    ...(item.recipeGold > 0 ? [{ key: 'recipe', label: t('recipe'), gold: item.recipeGold, className: 'bg-highlight' }] : []),
  ]
  const total = segments.reduce((sum, segment) => sum + segment.gold, 0)
  if (total === 0) return null

  return (
    <div className="flex w-full max-w-2xl flex-col gap-1.5">
      <div role="img" aria-label={t('goldBarLabel', { total: formatNumber(total) })} className="flex h-7 w-full">
        {segments.map((segment) => (
          <span
            key={segment.key}
            title={`${segment.label} · ${formatNumber(segment.gold)}`}
            className={cn('flex min-w-0 items-center justify-center overflow-hidden px-1.5 text-[11px] font-semibold whitespace-nowrap text-background', segment.className)}
            style={{ flex: segment.gold }}
          >
            <span className="truncate">
              {segment.label} {formatNumber(segment.gold)}
            </span>
          </span>
        ))}
      </div>
      <span className="text-center text-xs text-muted-foreground">{t('goldBarHint')}</span>
    </div>
  )
}
