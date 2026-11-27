import type { Region } from '../components/app-riot-id-search/regions'

export const homePath = '/'
export const playerRoutePattern = '/jogador/:region/:gameName/:tagLine'
export const liveGameRoutePattern = '/jogador/:region/:gameName/:tagLine/ao-vivo'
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
  return `/jogador/${region}/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
}

export function liveGamePath(player: PlayerRef) {
  return `${playerPath(player)}/ao-vivo`
}
