import type { CSSProperties, ReactNode } from 'react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'

import { dataDragonImage } from '../../api/data-dragon'
import { ApiError } from '../../api/types'
import { AppGameImage } from '../../components/app-game-image'
import { useDataDragonVersion } from '../../hooks/use-data-dragon-version'
import { homePath, itemPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import { panelTitleClass } from '../jogador/components/panel-skeleton'
import { useLoaded } from '../jogador/hooks/use-loaded'
import { formatNumber } from '../jogador/lol-format'
import { Gold, GoldBar, ItemTree } from './components/item-tree'
import { getItemPage } from './services/item-service'
import type { ItemDetailDto, ItemPageDto } from './services/item-service'

const knownMaps = [11, 12, 30] as const
const cardStyle = { '--tier': 'var(--highlight)' } as CSSProperties

export function ItemJogoPage() {
  const { t, i18n } = useTranslation('item-jogo')
  const { itemId } = useParams()
  const id = Number(itemId)
  const valid = Number.isInteger(id) && id > 0
  const loader = useCallback(() => getItemPage(id, i18n.language), [id, i18n.language])
  const { data, failed, error, reload } = useLoaded(valid ? loader : null)

  if (!valid || (failed && error instanceof ApiError && error.code === 'ITEM_DATA_NOT_FOUND')) {
    return (
      <Message title={t('notFound.title')}>
        <Link to={homePath} className="text-primary underline-offset-4 hover:underline">
          {t('notFound.back')}
        </Link>
      </Message>
    )
  }

  if (failed) {
    return (
      <Message title={t('loadError')}>
        <button type="button" onClick={reload} className="text-primary underline-offset-4 hover:underline">
          {t('retry')}
        </button>
      </Message>
    )
  }

  if (!data) return <ItemPageSkeleton />

  return <ItemPage page={data} />
}

function ItemPage({ page }: { page: ItemPageDto }) {
  const { t } = useTranslation('item-jogo')
  const { item, parts, into } = page
  const maps = knownMaps.filter((map) => item.maps.includes(map))

  return (
    <>
      <section className="relative overflow-hidden bg-header">
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
        <div className="relative mx-auto max-w-[1240px] px-4 pt-10 pb-8 sm:px-6">
          <ItemHero item={item} />
        </div>
      </section>

      <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-5 px-4 pt-7 pb-16 sm:px-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ItemCard item={item} />

        <div className="flex min-w-0 flex-col gap-5 border bg-card px-4.5 py-4">
          <Section title={t('build')}>
            {parts.length > 0 ? (
              <div className="flex flex-col items-center gap-4">
                <ItemTree item={item} parts={parts} />
                <GoldBar item={item} parts={parts} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t('basic')}</p>
            )}
          </Section>

          <Section title={t('into')}>
            {into.length > 0 ? (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-2">
                {into.map((next) => (
                  <li key={next.id} className="min-w-0">
                    <ItemLink id={next.id} name={next.name} gold={next.gold} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t('final')}</p>
            )}
          </Section>

          {maps.length > 0 && (
            <Section title={t('maps.title')}>
              <ul className="flex flex-wrap gap-2">
                {maps.map((map) => (
                  <li key={map} className="border border-input px-2.5 py-1 text-xs">
                    {t(`maps.${map}`)}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </>
  )
}

function ItemHero({ item }: { item: ItemDetailDto }) {
  const { t } = useTranslation('item-jogo')
  const version = useDataDragonVersion()

  return (
    <div className="flex flex-wrap items-center gap-6">
      <span className="block size-24 shrink-0 bg-highlight p-0.5 clip-corner">
        <AppGameImage
          src={version ? dataDragonImage.item(version, item.id) : null}
          className="size-full font-display text-[26px] font-bold text-muted-foreground clip-corner"
          fallback={item.name.slice(0, 2).toUpperCase()}
        />
      </span>
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2">
        <h1 className="text-[40px] break-words">{item.name}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {item.gold > 0 && <Gold value={item.gold} className="text-xl" />}
          {item.sellGold > 0 && (
            <span className="text-sm text-muted-foreground">{t('sell', { value: formatNumber(item.sellGold) })}</span>
          )}
          {item.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <li key={tag} className="border border-input px-2 py-0.5 text-xs text-muted-foreground">
                  {t(`tags.${tag}`, { defaultValue: tag })}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function ItemCard({ item }: { item: ItemDetailDto }) {
  const { t } = useTranslation('item-jogo')
  const effects = item.effect.split('\n\n').filter((paragraph) => paragraph.trim().length > 0)

  return (
    <aside className="card-tooltip lg:sticky lg:top-6" style={cardStyle}>
      <div className="card-tooltip-face no-sheen flex flex-col gap-4 px-5 py-4.5">
        <h2 className={cn('relative', panelTitleClass, 'text-highlight')}>{t('stats')}</h2>
        {item.stats.length > 0 ? (
          <ul className="relative flex flex-col gap-1.5 text-sm">
            {item.stats.map((stat) => (
              <li key={stat}>
                <StatLine text={stat} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="relative text-sm text-muted-foreground">{t('noStats')}</p>
        )}
        {effects.map((paragraph) => {
          const [first, ...rest] = paragraph.split('\n')
          return (
            <p key={paragraph} className="relative border-l-2 border-highlight pl-3 text-sm leading-relaxed text-muted-foreground">
              {rest.length > 0 ? (
                <>
                  <span className="block font-display font-bold text-highlight">{first}</span>
                  <span className="whitespace-pre-line text-foreground">{rest.join('\n')}</span>
                </>
              ) : (
                <span className="text-foreground">{first}</span>
              )}
            </p>
          )
        })}
      </div>
    </aside>
  )
}

function StatLine({ text }: { text: string }) {
  const match = /^([+-]?[\d.,]+%?)\s*(.*)$/.exec(text)
  if (!match) return <span>{text}</span>
  return (
    <>
      <span className="font-display font-bold text-primary tabular-nums">{match[1]}</span> {match[2]}
    </>
  )
}

function ItemLink({ id, name, gold }: { id: number; name: string; gold: number }) {
  const version = useDataDragonVersion()
  return (
    <Link
      to={itemPath(id)}
      className="flex min-w-0 items-center gap-2.5 border px-2.5 py-2 outline-none transition-colors hover:border-primary/40 focus-visible:border-primary motion-reduce:transition-none"
    >
      <AppGameImage src={version ? dataDragonImage.item(version, id) : null} className="size-9 shrink-0" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{name}</span>
        <Gold value={gold} small />
      </span>
    </Link>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b pb-5 last:border-b-0 last:pb-0">
      <h2 className={panelTitleClass}>{title}</h2>
      {children}
    </section>
  )
}

function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-3 px-4 py-16 sm:px-6">
      <h1 className="text-3xl">{title}</h1>
      {children}
    </div>
  )
}

function ItemPageSkeleton() {
  const bar = 'block animate-pulse bg-accent motion-reduce:animate-none'
  return (
    <div aria-busy="true">
      <section className="bg-header">
        <div className="mx-auto flex max-w-[1240px] items-center gap-6 px-4 pt-10 pb-8 sm:px-6">
          <span className={cn(bar, 'size-24 clip-corner')} />
          <span className="flex flex-col gap-3">
            <span className={cn(bar, 'h-9 w-72')} />
            <span className={cn(bar, 'h-5 w-96 max-w-[60vw]')} />
          </span>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-5 px-4 pt-7 sm:px-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <span className={cn(bar, 'h-64')} />
        <span className={cn(bar, 'h-96')} />
      </div>
    </div>
  )
}
