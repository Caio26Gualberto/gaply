import { apiGet, apiPost } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'
import {
  mockChampionStats,
  mockMastery,
  mockMatches,
  mockRecentSummary,
  mockTimeline,
  mockUseSelf,
  respond,
} from './mocks'

export const tiers = [
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
  'CHALLENGER',
] as const

export type Tier = (typeof tiers)[number]

export type Division = 'I' | 'II' | 'III' | 'IV'

export type RankedQueue = 'RANKED_SOLO_5x5' | 'RANKED_FLEX_SR'

export type Position = 'TOP' | 'JUNGLE' | 'MIDDLE' | 'BOTTOM' | 'UTILITY'

export type TeamId = 100 | 200

export type RankDto = {
  queue: RankedQueue
  tier: Tier
  division: Division | null
  leaguePoints: number
  wins: number
  losses: number
}

export type PlayerProfileDto = {
  puuid: string
  gameName: string
  tagLine: string
  region: Region
  profileIconId: number
  summonerLevel: number
  updatedAt: string
  ranks: RankDto[]
  inGameSince: string | null
}

export type ParticipantDto = {
  puuid: string
  gameName: string
  tagLine: string
  teamId: TeamId
  position: Position
  championKey: string
  championName: string
  champLevel: number
  kills: number
  deaths: number
  assists: number
  totalDamageDealtToChampions: number
  goldEarned: number
  totalMinionsKilled: number
  visionScore: number
  items: number[]
  summonerSpells: [string, string]
  keystoneIcon: string
  secondaryStyleIcon: string
  largestMultiKill: number
  rank: { tier: Tier; division: Division | null } | null
}

export type TeamDto = {
  teamId: TeamId
  win: boolean
  kills: number
  towers: number
  dragons: number
  heralds: number
  barons: number
}

export type MatchDto = {
  matchId: string
  queueId: number
  gameEndTimestamp: string
  gameDurationSeconds: number
  teams: TeamDto[]
  participants: ParticipantDto[]
}

export type MatchPageDto = {
  items: MatchDto[]
  hasMore: boolean
}

export type RecentSummaryDto = {
  results: boolean[]
  kills: number
  deaths: number
  assists: number
  positions: { position: Position; games: number }[]
}

export type ChampionStatsDto = {
  championKey: string
  championName: string
  games: number
  wins: number
  kills: number
  deaths: number
  assists: number
}

export type MasteryDto = {
  championKey: string
  championName: string
  level: number
  points: number
}

export type TimelineEventType = 'FIRST_BLOOD' | 'DRAGON' | 'HERALD' | 'TOWER' | 'BARON' | 'NEXUS'

export type TimelineDto = {
  goldDiffByMinute: number[]
  events: { atSeconds: number; type: TimelineEventType; teamId: TeamId }[]
}

export type PlayerRef = {
  region: Region
  gameName: string
  tagLine: string
}

export const matchPageSize = 10

const playersPath = '/api/players'

export async function getPlayerProfile(player: PlayerRef) {
  const profile = await apiGet<PlayerProfileDto>(
    `${playersPath}/${player.region}/${encodeURIComponent(player.gameName)}/${encodeURIComponent(player.tagLine)}`,
    undefined,
    { toastError: false },
  )
  mockUseSelf(profile)
  return profile
}

export async function refreshPlayer(region: Region, puuid: string) {
  const profile = await apiPost<PlayerProfileDto>(
    `${playersPath}/${region}/${encodeURIComponent(puuid)}/refresh`,
    undefined,
    { toastError: false },
  )
  mockUseSelf(profile)
  return profile
}

export function getPlayerMatches(puuid: string, queueId: number | null, start: number) {
  return respond<MatchPageDto>(mockMatches(puuid, queueId, start, matchPageSize))
}

export function getRecentSummary(puuid: string) {
  return respond<RecentSummaryDto>(mockRecentSummary(puuid))
}

export function getChampionStats(puuid: string) {
  return respond<ChampionStatsDto[]>(mockChampionStats(puuid))
}

export function getMastery(puuid: string) {
  return respond<MasteryDto[]>(mockMastery(puuid))
}

export function getMatchTimeline(matchId: string) {
  return respond<TimelineDto>(mockTimeline(matchId))
}
