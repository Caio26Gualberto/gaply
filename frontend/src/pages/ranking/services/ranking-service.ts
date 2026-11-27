import { apiGet } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'

export type RankingQueue = 'solo' | 'flex'
export type LadderTier = 'CHALLENGER' | 'GRANDMASTER'

export type RankingEntryDto = {
  position: number
  tier: LadderTier
  puuid: string
  gameName: string | null
  tagLine: string | null
  profileIconId: number
  leaguePoints: number
  wins: number
  losses: number
  hotStreak: boolean
  veteran: boolean
  freshBlood: boolean
}

export type RankingDto = {
  region: Region
  queue: RankingQueue
  fetchedAt: string
  challengerCutoff: number | null
  grandmasterCutoff: number | null
  challengerCount: number
  grandmasterCount: number
  entries: RankingEntryDto[]
}

export function getRanking(region: Region, queue: RankingQueue) {
  return apiGet<RankingDto>(`/api/ranking/${region}`, { queue }, { toastError: false })
}
