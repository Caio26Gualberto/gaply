import { useSyncExternalStore } from 'react'

import { isRegion } from './regions'
import type { Region } from './regions'

export type RecentSearchDetails = {
  profileIconId: number
  summonerLevel: number
  rank: { tier: string; division: string | null } | null
}

export type RecentSearch = {
  region: Region
  gameName: string
  tagLine: string
  details?: RecentSearchDetails
}

const storageKey = 'gaply-recent-searches'
const maxEntries = 8

const listeners = new Set<() => void>()

function read(): RecentSearch[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is RecentSearch =>
        typeof entry?.gameName === 'string' && typeof entry?.tagLine === 'string' && isRegion(entry?.region),
    )
  } catch {
    return []
  }
}

let current = read()

function sameEntry(a: RecentSearch, b: RecentSearch) {
  return (
    a.region === b.region &&
    a.gameName.toLowerCase() === b.gameName.toLowerCase() &&
    a.tagLine.toLowerCase() === b.tagLine.toLowerCase()
  )
}

function save(next: RecentSearch[]) {
  current = next
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    current = next
  }
  listeners.forEach((listener) => listener())
}

export function addRecentSearch(entry: RecentSearch) {
  const previous = current.find((item) => sameEntry(item, entry))
  const merged = { ...entry, details: entry.details ?? previous?.details }
  save([merged, ...current.filter((item) => !sameEntry(item, entry))].slice(0, maxEntries))
}

export function updateRecentSearch(entry: RecentSearch) {
  if (!current.some((item) => sameEntry(item, entry))) return
  save(current.map((item) => (sameEntry(item, entry) ? { ...item, ...entry } : item)))
}

export function removeRecentSearch(entry: RecentSearch) {
  save(current.filter((item) => !sameEntry(item, entry)))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useRecentSearches() {
  return useSyncExternalStore(subscribe, () => current)
}
