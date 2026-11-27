import { Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiCodes } from '../../../api/api-codes'
import { ApiError, retryAfterSeconds } from '../../../api/types'
import { AppButton } from '../../../components/app-button'
import type { Region } from '../../../components/app-riot-id-search'
import { cn } from '../../../lib/utils'
import { usePlayerMatches } from '../hooks/use-player-matches'
import { queueFilters, queueLabel } from '../lol-format'
import { MatchRow } from './match-row'

export function MatchHistory({ region, puuid }: { region: Region; puuid: string }) {
  const { t } = useTranslation('jogador')
  const { items, hasMore, loading, loadingMore, error, queueId, changeQueue, loadMore, retry } = usePlayerMatches(region, puuid)
  const seconds = retryAfterSeconds(error)
  const errorText = error
    ? error instanceof ApiError && error.code === ApiCodes.riotBusy && seconds
      ? t('loadError.busy', { seconds })
      : t('loadError.unavailable')
    : null
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <section aria-label={t('matches.title')} className="flex flex-col gap-4">
      <div role="group" aria-label={t('filter.label')} className="flex flex-wrap gap-2">
        {queueFilters.map((queue) => {
          const selected = queue === queueId
          return (
            <button
              key={queue ?? 'all'}
              type="button"
              aria-pressed={selected}
              onClick={() => changeQueue(queue)}
              className={cn(
                'min-h-9 border px-3.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
                selected
                  ? 'border-primary bg-secondary text-primary'
                  : 'border-input text-muted-foreground hover:text-foreground',
              )}
            >
              {queue === null ? t('filter.all') : queueLabel(t, queue)}
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-1.5" aria-busy={loading}>
        {items.map((match) => {
          const self = match.participants.find((participant) => participant.puuid === puuid)
          if (!self) return null
          return (
            <MatchRow
              key={match.matchId}
              region={region}
              match={match}
              self={self}
              expanded={expanded === match.matchId}
              onToggle={() => setExpanded((current) => (current === match.matchId ? null : match.matchId))}
            />
          )
        })}

        {loading && items.length === 0 && (
          <div className="grid min-h-40 place-items-center text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {errorText && !loading && (
          <div role="alert" className="flex flex-col items-center gap-3 border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
            <p>{errorText}</p>
            <AppButton intent="neutral" size="sm" onClick={retry}>
              {t('loadError.retry')}
            </AppButton>
          </div>
        )}

        {!loading && !errorText && items.length === 0 && (
          <p className="border bg-card px-4 py-10 text-center text-sm text-muted-foreground">{t('matches.empty')}</p>
        )}
      </div>

      {hasMore && !errorText && (
        <AppButton
          intent="neutral"
          size="lg"
          loading={loadingMore}
          onClick={loadMore}
          className="min-h-12 font-display tracking-[0.08em] uppercase"
        >
          {t('matches.loadMore')}
        </AppButton>
      )}
    </section>
  )
}
