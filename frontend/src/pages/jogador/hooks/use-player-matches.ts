import { useCallback, useEffect, useState } from 'react'

import type { Region } from '../../../components/app-riot-id-search'
import { getPlayerMatches } from '../services/jogador-service'
import type { MatchDto } from '../services/jogador-service'

export function usePlayerMatches(region: Region, puuid: string | null) {
  const [queueId, setQueueId] = useState<number | null>(null)
  const [start, setStart] = useState(0)
  const [items, setItems] = useState<MatchDto[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!puuid) return
    let cancelled = false
    setLoading(true)
    setError(null)

    getPlayerMatches(region, puuid, queueId, start)
      .then((page) => {
        if (cancelled) return
        setItems((current) => (start === 0 ? page.items : [...current, ...page.items]))
        setHasMore(page.hasMore)
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setError(caught)
        if (start === 0) {
          setItems([])
          setHasMore(false)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [region, puuid, queueId, start, attempt])

  const changeQueue = useCallback((value: number | null) => {
    setStart(0)
    setItems([])
    setQueueId(value)
  }, [])

  const loadMore = useCallback(() => {
    setStart(items.length)
  }, [items.length])

  const retry = useCallback(() => setAttempt((current) => current + 1), [])

  return {
    items,
    hasMore,
    loading,
    loadingMore: loading && start > 0,
    error,
    queueId,
    changeQueue,
    loadMore,
    retry,
  }
}
