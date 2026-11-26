import { useCallback, useEffect, useState } from 'react'

import { getPlayerMatches } from '../services/jogador-service'
import type { MatchDto } from '../services/jogador-service'

export function usePlayerMatches(puuid: string | null) {
  const [queueId, setQueueId] = useState<number | null>(null)
  const [start, setStart] = useState(0)
  const [items, setItems] = useState<MatchDto[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!puuid) return
    let cancelled = false
    setLoading(true)

    getPlayerMatches(puuid, queueId, start)
      .then((page) => {
        if (cancelled) return
        setItems((current) => (start === 0 ? page.items : [...current, ...page.items]))
        setHasMore(page.hasMore)
      })
      .catch(() => {
        if (!cancelled && start === 0) {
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
  }, [puuid, queueId, start])

  const changeQueue = useCallback((value: number | null) => {
    setStart(0)
    setItems([])
    setQueueId(value)
  }, [])

  const loadMore = useCallback(() => {
    setStart(items.length)
  }, [items.length])

  return {
    items,
    hasMore,
    loading,
    loadingMore: loading && start > 0,
    queueId,
    changeQueue,
    loadMore,
  }
}
