import type { Division, PlayerRef, Position, TeamId, Tier } from '../../jogador/services/jogador-service'
import { mockLiveGame, respond } from './mocks'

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
  rank: { tier: Tier; division: Division | null; leaguePoints: number; wins: number; losses: number } | null
}

export type LiveGameDto = {
  queueId: number
  gameStartTime: string
  bans: { teamId: TeamId; championKey: string; championName: string }[]
  participants: LiveParticipantDto[]
}

export function getLiveGame(player: PlayerRef) {
  return respond<LiveGameDto | null>(mockLiveGame(player))
}
