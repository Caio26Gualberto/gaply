import { apiGet } from './base-service'

export type PlayerSuggestionDto = {
  gameName: string
  tagLine: string
  profileIconId: number
  summonerLevel: number
  rank: { tier: string; division: string | null; leaguePoints: number } | null
}

export function getPlayerSuggestions(region: string, query: string) {
  return apiGet<PlayerSuggestionDto[]>(`/api/players/${region}/suggest`, { q: query }, { toastError: false })
}
