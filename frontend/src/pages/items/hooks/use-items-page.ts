import { useCallback, useEffect, useState } from 'react'

import { emptyPage } from '../../../api/types'
import type { PagedResult } from '../../../api/types'
import { defaultPageSize } from '../../../components/app-pagination'
import { useDebouncedValue } from '../../../hooks/use-debounced-value'
import { archiveItem, deleteItem, getItems } from '../services/items-service'
import type { ItemDto } from '../services/items-service'

const SEARCH_DEBOUNCE_MS = 350

export function useItemsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS)
  const [status, setStatus] = useState<number | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [result, setResult] = useState<PagedResult<ItemDto>>(emptyPage(defaultPageSize))
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    getItems({
      page,
      pageSize,
      search: debouncedSearch.trim() || undefined,
      status: status ?? undefined,
      from: from || undefined,
      to: to || undefined,
    })
      .then((loaded) => {
        if (!cancelled) setResult(loaded)
      })
      .catch(() => {
        if (!cancelled) setResult(emptyPage(pageSize))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [page, pageSize, debouncedSearch, status, from, to, version])

  const refresh = useCallback(() => setVersion((current) => current + 1), [])

  const changeSearch = useCallback((value: string) => {
    setPage(1)
    setSearch(value)
  }, [])

  const changeStatus = useCallback((value: number | null) => {
    setPage(1)
    setStatus(value)
  }, [])

  const changeFrom = useCallback((value: string) => {
    setPage(1)
    setFrom(value)
  }, [])

  const changeTo = useCallback((value: string) => {
    setPage(1)
    setTo(value)
  }, [])

  const changePageSize = useCallback((value: number) => {
    setPage(1)
    setPageSize(value)
  }, [])

  const archive = useCallback(
    async (id: number) => {
      setBusy(true)
      try {
        await archiveItem(id)
        refresh()
        return true
      } catch {
        return false
      } finally {
        setBusy(false)
      }
    },
    [refresh],
  )

  const remove = useCallback(
    async (id: number) => {
      setBusy(true)
      try {
        await deleteItem(id)
        refresh()
        return true
      } catch {
        return false
      } finally {
        setBusy(false)
      }
    },
    [refresh],
  )

  return {
    items: result.items,
    page,
    pageSize,
    totalPages: result.totalPages,
    totalCount: result.totalCount,
    loading,
    busy,
    search,
    status,
    from,
    to,
    setPage,
    changeSearch,
    changeStatus,
    changeFrom,
    changeTo,
    changePageSize,
    archive,
    remove,
  }
}
