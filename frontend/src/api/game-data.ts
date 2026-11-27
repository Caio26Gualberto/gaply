import { apiGet } from './base-service'

export type ItemInfoDto = {
  id: number
  name: string
  gold: number
  stats: string[]
  effect: string
}

const cache = new Map<string, Promise<ItemInfoDto>>()

export function getItemInfo(itemId: number, language: string) {
  const key = `${language}:${itemId}`
  const cached = cache.get(key)
  if (cached) return cached
  const request = apiGet<ItemInfoDto>(`/api/game-data/items/${itemId}`, { lang: language }, { toastError: false })
  cache.set(key, request)
  request.catch(() => cache.delete(key))
  return request
}
