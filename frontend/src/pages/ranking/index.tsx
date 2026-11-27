import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { AppButton } from '../../components/app-button'
import { AppSelect } from '../../components/app-select'
import { defaultRegion, isRegion, regions } from '../../components/app-riot-id-search'
import type { Region } from '../../components/app-riot-id-search'
import { rankingPath } from '../../layout/site-routes'
import { cn } from '../../lib/utils'
import { TierEmblem } from '../jogador/components/tier-emblem'
import { useLoaded } from '../jogador/hooks/use-loaded'
import { formatNumber, formatRelative } from '../jogador/lol-format'
import { PlayerIcon, PlayerName, WinLoss } from './components/ranking-player'
import { RankingList } from './components/ranking-list'
import { getRanking } from './services/ranking-service'
import type { LadderTier, RankingDto, RankingEntryDto, RankingQueue } from './services/ranking-service'

const queues: RankingQueue[] = ['solo', 'flex']

const medalClass: Record<1 | 2 | 3, string> = {
  1: 'border-t-highlight bg-linear-to-b from-highlight/12 to-card',
  2: 'border-t-tier-silver bg-card',
  3: 'border-t-tier-bronze bg-card',
}

const medalTextClass: Record<1 | 2 | 3, string> = {
  1: 'text-highlight',
  2: 'text-tier-silver',
  3: 'text-tier-bronze',
}

const cutoffBorderClass: Record<LadderTier, string> = {
  CHALLENGER: 'border-l-tier-challenger',
  GRANDMASTER: 'border-l-tier-grandmaster',
}

const cutoffTextClass: Record<LadderTier, string> = {
  CHALLENGER: 'text-tier-challenger',
  GRANDMASTER: 'text-tier-grandmaster',
}

export function RankingPage() {
  const { t } = useTranslation(['ranking', 'common'])
  const params = useParams<{ region: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const region: Region = isRegion(params.region) ? params.region : defaultRegion
  const queue: RankingQueue = searchParams.get('queue') === 'flex' ? 'flex' : 'solo'
  const loader = useCallback(() => getRanking(region, queue), [region, queue])
  const { data, failed, loading, reload } = useLoaded(loader)

  const changeQueue = (next: RankingQueue) => setSearchParams(next === 'solo' ? {} : { queue: next })
  const changeRegion = (next: string | null) => {
    if (next && isRegion(next)) navigate({ pathname: rankingPath(next), search: queue === 'solo' ? '' : '?queue=flex' })
  }

  return (
    <>
      <section className="relative border-b">
        <div aria-hidden="true" className="absolute inset-0 bg-grid opacity-60" />
        <div className="relative mx-auto flex max-w-[1080px] flex-col gap-2 px-4 pt-10 pb-8 sm:px-6">
          <span className="font-display text-[13px] font-semibold tracking-[0.2em] text-primary uppercase">
            {t(`common:regions.${region}.name`)} · {t(`queue.${queue}`)}
          </span>
          <h1 className="text-[32px] leading-tight sm:text-[40px]">{t('title')}</h1>
          <p className="max-w-[620px] text-muted-foreground">{t('subtitle')}</p>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1080px] flex-col gap-4 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t('queueLabel')} className="inline-flex border">
            {queues.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === queue}
                onClick={() => changeQueue(item)}
                className={cn(
                  'px-3 py-1.5 font-display text-[13px] font-semibold text-muted-foreground outline-none focus-visible:text-primary',
                  item === queue && 'bg-accent text-foreground shadow-[inset_0_-2px_0_var(--primary)]',
                )}
              >
                {t(`queue.${item}`)}
              </button>
            ))}
          </div>
          <AppSelect
            value={region}
            onChange={changeRegion}
            options={regions.map((code) => ({ value: code, label: t(`common:regions.${code}.short`) }))}
            ariaLabel={t('regionLabel')}
            size="sm"
            className="w-24"
          />
          {data && (
            <span className="w-full text-xs text-subtle-foreground sm:ml-auto sm:w-auto">
              {t('updated', { when: formatRelative(data.fetchedAt) })}
            </span>
          )}
        </div>

        {failed ? (
          <div className="flex flex-col items-start gap-3 border bg-card px-5 py-4">
            <p className="text-muted-foreground">{t('loadError')}</p>
            <AppButton intent="secondary" onClick={reload}>
              {t('common:actions.retry')}
            </AppButton>
          </div>
        ) : data && !loading ? (
          <RankingContent key={`${region}-${queue}`} data={data} region={region} />
        ) : (
          <RankingSkeleton />
        )}
      </div>
    </>
  )
}

function RankingContent({ data, region }: { data: RankingDto; region: Region }) {
  const { t } = useTranslation('ranking')
  const podium = data.entries.slice(0, 3)
  const rest = data.entries.slice(3)

  if (data.entries.length === 0) return <p className="border bg-card px-5 py-4 text-muted-foreground">{t('empty')}</p>

  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Cutoff tier="CHALLENGER" value={data.challengerCutoff} slots={data.challengerCount} />
        <Cutoff tier="GRANDMASTER" value={data.grandmasterCutoff} slots={data.grandmasterCount} />
      </div>

      <ol aria-label={t('podiumLabel')} className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {podium.map((entry) => (
          <PodiumCard key={entry.puuid} entry={entry} region={region} />
        ))}
      </ol>

      {rest.length > 0 && <RankingList entries={rest} region={region} challengerCutoff={data.challengerCutoff} />}
    </>
  )
}

function Cutoff({ tier, value, slots }: { tier: LadderTier; value: number | null; slots: number }) {
  const { t } = useTranslation('ranking')
  return (
    <div className={cn('flex items-center gap-3 border border-l-2 bg-card px-3 py-2.5', cutoffBorderClass[tier])}>
      <TierEmblem tier={tier} className="size-8" />
      <div className="flex flex-col">
        <strong className={cn('font-display text-lg leading-tight', cutoffTextClass[tier])}>
          {value === null ? '—' : t('lp', { value: formatNumber(value) })}
        </strong>
        <span className="text-xs text-subtle-foreground">{t(`cutoff.${tier}`, { count: slots })}</span>
      </div>
    </div>
  )
}

function PodiumCard({ entry, region }: { entry: RankingEntryDto; region: Region }) {
  const { t } = useTranslation('ranking')
  const place = entry.position as 1 | 2 | 3
  return (
    <li className={cn('grid grid-cols-[24px_40px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-0.5 border border-t-2 px-3 py-2.5', medalClass[place])}>
      <span className={cn('row-span-2 text-center font-display text-[22px] font-bold', medalTextClass[place])}>{entry.position}</span>
      <PlayerIcon entry={entry} className="row-span-2 size-10 text-[13px]" />
      <PlayerName entry={entry} region={region} className="text-[14.5px]" />
      <span className="flex items-baseline gap-2.5">
        <span className="font-display font-bold tabular-nums">{t('lp', { value: formatNumber(entry.leaguePoints) })}</span>
        <WinLoss entry={entry} />
      </span>
    </li>
  )
}

function RankingSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <span className="h-14 animate-pulse bg-accent motion-reduce:animate-none" />
        <span className="h-14 animate-pulse bg-accent motion-reduce:animate-none" />
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <span key={index} className="h-16 animate-pulse bg-accent motion-reduce:animate-none" />
        ))}
      </div>
      <div className="flex flex-col gap-px">
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index} className="h-10 animate-pulse bg-accent motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  )
}
