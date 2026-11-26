import { useCallback, useEffect, useState } from 'react'

export function useLoaded<T>(loader: (() => Promise<T>) | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(loader !== null)
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!loader) return
    let cancelled = false
    setLoading(true)
    setFailed(false)

    loader()
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch(() => {
        if (!cancelled) {
          setData(null)
          setFailed(true)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [loader, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  return { data, loading, failed, reload }
}
