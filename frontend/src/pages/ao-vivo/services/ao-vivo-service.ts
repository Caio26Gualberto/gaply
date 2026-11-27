import { apiGet } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'
import type { MatchRanksDto, Position, RankBriefDto, TeamId } from '../../jogador/services/jogador-service'

export type LiveParticipantDto = {
  puuid: string
  gameName: string
  tagLine: string
  teamId: TeamId
  championKey: string
  championName: string
  summonerSpells: [string, string]
  keystoneIcon: string
  secondaryStyleIcon: string
  inferredPosition: Position
  rank: RankBriefDto | null
  flexRank: RankBriefDto | null
}

export type LiveGameDto = {
  queueId: number
  gameStartTime: string | null
  bans: { teamId: TeamId; championKey: string; championName: string }[]
  participants: LiveParticipantDto[]
}

export type LiveStatusDto = {
  inGame: boolean
  game: LiveGameDto | null
}

const quiet = { toastError: false }

export function getLiveStatus(region: Region, puuid: string) {
  return apiGet<LiveStatusDto>(`/api/players/${region}/${encodeURIComponent(puuid)}/live`, undefined, quiet)
}

export function getLiveRanks(region: Region, puuid: string) {
  return apiGet<MatchRanksDto>(`/api/players/${region}/${encodeURIComponent(puuid)}/live/ranks`, undefined, quiet)
}
