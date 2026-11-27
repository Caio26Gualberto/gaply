import { Tooltip as TooltipPrimitive } from 'radix-ui'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { getItemInfo } from '../../../api/game-data'
import type { ItemInfoDto } from '../../../api/game-data'
import { formatNumber } from '../lol-format'

type ItemTooltipProps = {
  itemId: number
  children: ReactNode
}

export function ItemTooltip({ itemId, children }: ItemTooltipProps) {
  const { t, i18n } = useTranslation('jogador')
  const [info, setInfo] = useState<ItemInfoDto | null>(null)
  const [failed, setFailed] = useState(false)

  const load = (open: boolean) => {
    if (!open || info) return
    getItemInfo(itemId, i18n.language)
      .then((loaded) => {
        setInfo(loaded)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }

  return (
    <TooltipPrimitive.Root onOpenChange={load}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side="top"
          sideOffset={8}
          collisionPadding={8}
          className="card-tooltip z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none"
        >
          <div className="card-tooltip-face no-sheen flex w-72 max-w-[80vw] flex-col gap-2 px-3.5 py-3">
            {info ? (
              <>
                <span className="relative flex items-baseline justify-between gap-3">
                  <span className="font-display text-sm font-bold">{info.name}</span>
                  {info.gold > 0 && (
                    <span className="shrink-0 text-xs font-semibold text-highlight">
                      {t('itemGold', { value: formatNumber(info.gold) })}
                    </span>
                  )}
                </span>
                {info.stats.length > 0 && (
                  <ul className="relative flex flex-col gap-0.5 text-xs text-primary">
                    {info.stats.map((stat) => (
                      <li key={stat}>{stat}</li>
                    ))}
                  </ul>
                )}
                {info.effect.split('\n\n').map((paragraph) => {
                  const [first, ...rest] = paragraph.split('\n')
                  return (
                    <p key={paragraph} className="relative text-xs leading-relaxed text-muted-foreground">
                      {rest.length > 0 ? (
                        <>
                          <span className="block font-semibold text-foreground">{first}</span>
                          <span className="whitespace-pre-line">{rest.join('\n')}</span>
                        </>
                      ) : (
                        first
                      )}
                    </p>
                  )
                })}
              </>
            ) : failed ? (
              <span className="relative text-xs text-muted-foreground">{t('loadError.unavailable')}</span>
            ) : (
              <span aria-hidden="true" className="relative flex flex-col gap-1.5">
                <span className="h-3.5 w-32 animate-pulse bg-accent motion-reduce:animate-none" />
                <span className="h-2.5 w-44 animate-pulse bg-accent motion-reduce:animate-none" />
                <span className="h-2.5 w-40 animate-pulse bg-accent motion-reduce:animate-none" />
              </span>
            )}
          </div>
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
