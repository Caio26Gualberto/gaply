import type { Region } from '../components/app-riot-id-search/regions'

export const homePath = '/'
export const playerRoutePattern = '/player/:region/:riotId'
export const liveGameRoutePattern = '/player/:region/:riotId/live'
export const legacyPlayerRoutePattern = '/jogador/:region/:gameName/:tagLine'
export const legacyLiveGameRoutePattern = '/jogador/:region/:gameName/:tagLine/ao-vivo'
export const rankingRoot = '/ranking'
export const rankingRoutePattern = '/ranking/:region'

export function rankingPath(region: Region) {
  return `${rankingRoot}/${region}`
}

export const serverStatusRoot = '/status'
export const serverStatusRoutePattern = '/status/:region'

export function serverStatusPath(region: Region) {
  return `${serverStatusRoot}/${region}`
}

type PlayerRef = {
  region: Region
  gameName: string
  tagLine: string
}

export function playerPath({ region, gameName, tagLine }: PlayerRef) {
  return `/player/${region}/${encodeURIComponent(`${gameName}-${tagLine}`)}`
}

export function liveGamePath(player: PlayerRef) {
  return `${playerPath(player)}/live`
}

export function parsePlayerSlug(riotId: string | undefined) {
  const value = riotId ?? ''
  const separator = value.lastIndexOf('-')
  if (separator <= 0) return { gameName: value, tagLine: '' }
  return { gameName: value.slice(0, separator), tagLine: value.slice(separator + 1) }
}

export const itemRoutePattern = '/item/:itemId'

export function itemPath(itemId: number) {
  return `/item/${itemId}`
}
