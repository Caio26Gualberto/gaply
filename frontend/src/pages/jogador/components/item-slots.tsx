import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'

type ItemSlotsProps = {
  items: number[]
  size?: 'sm' | 'md'
}

export function ItemSlots({ items, size = 'md' }: ItemSlotsProps) {
  const { t } = useTranslation('jogador')
  const slot = size === 'md' ? 'size-7' : 'size-6'

  return (
    <span role="img" aria-label={t('items')} className="flex shrink-0 gap-0.5">
      {items.map((item, index) => (
        <span
          key={index}
          className={cn(
            slot,
            item === 0 ? 'bg-secondary' : 'bg-accent',
            index === items.length - 1 && 'rounded-full',
          )}
        />
      ))}
    </span>
  )
}

export function SpellSlots({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const slot = size === 'md' ? 'size-[22px]' : 'size-4'
  return (
    <span aria-hidden="true" className="flex shrink-0 flex-col gap-0.5">
      <span className={cn(slot, 'bg-accent')} />
      <span className={cn(slot, 'bg-accent')} />
    </span>
  )
}

export function KeystoneSlot() {
  return <span aria-hidden="true" className="size-[26px] shrink-0 rounded-full bg-accent" />
}
