import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { dataDragonImage } from '../../../api/data-dragon'
import { AppGameImage } from '../../../components/app-game-image'
import { useDataDragonVersion } from '../../../hooks/use-data-dragon-version'
import { itemPath } from '../../../layout/site-routes'
import { cn } from '../../../lib/utils'
import { ItemTooltip } from './item-tooltip'

type ItemSlotsProps = {
  items: number[]
  size?: 'sm' | 'md'
}

export function ItemSlots({ items, size = 'md' }: ItemSlotsProps) {
  const { t } = useTranslation('jogador')
  const version = useDataDragonVersion()
  const slot = size === 'md' ? 'size-7' : 'size-6'

  return (
    <span role="group" aria-label={t('items')} className="flex shrink-0 gap-0.5">
      {items.map((item, index) => {
        const image = (
          <AppGameImage
            key={index}
            src={item !== 0 && version ? dataDragonImage.item(version, item) : null}
            className={cn(slot, item === 0 && 'bg-secondary', index === items.length - 1 && 'rounded-full')}
          />
        )
        if (item === 0) return image
        return (
          <ItemTooltip key={index} itemId={item}>
            <Link
              to={itemPath(item)}
              aria-label={t('openItem')}
              className="inline-flex outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {image}
            </Link>
          </ItemTooltip>
        )
      })}
    </span>
  )
}

type SpellSlotsProps = {
  spells: [string, string]
  size?: 'sm' | 'md'
}

export function SpellSlots({ spells, size = 'md' }: SpellSlotsProps) {
  const version = useDataDragonVersion()
  const slot = size === 'md' ? 'size-[22px]' : 'size-4'
  return (
    <span className="flex shrink-0 flex-col gap-0.5">
      {spells.map((spell) => (
        <AppGameImage key={spell} src={version ? dataDragonImage.spell(version, spell) : null} className={slot} />
      ))}
    </span>
  )
}

type RuneSlotsProps = {
  keystoneIcon: string
  secondaryStyleIcon: string
}

export function RuneSlots({ keystoneIcon, secondaryStyleIcon }: RuneSlotsProps) {
  return (
    <span className="flex shrink-0 flex-col items-center gap-0.5">
      <AppGameImage src={dataDragonImage.rune(keystoneIcon)} className="size-[26px] rounded-full bg-background" />
      <AppGameImage src={dataDragonImage.rune(secondaryStyleIcon)} className="size-4 rounded-full bg-transparent p-px" />
    </span>
  )
}
