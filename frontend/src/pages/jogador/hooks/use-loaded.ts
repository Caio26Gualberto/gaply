import { useCallback, useEffect, useState } from 'react'

export function useLoaded<T>(loader: (() => Promise<T>) | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(loader !== null)
  const [failed, setFailed] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!loader) return
    let cancelled = false
    setLoading(true)
    setFailed(false)
    setError(null)

    loader()
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setData(null)
          setFailed(true)
          setError(caught)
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

  return { data, loading, failed, error, reload }
}
