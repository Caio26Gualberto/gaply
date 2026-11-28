import { apiGet, apiPost } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'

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

export type RankBriefDto = {
  tier: Tier
  division: Division | null
  leaguePoints: number
  wins: number
  losses: number
}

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
  rank: RankBriefDto | null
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

export type RecentResultDto = {
  win: boolean
  championKey: string
  championName: string
  kills: number
  deaths: number
  assists: number
}

export type RecentSummaryDto = {
  results: RecentResultDto[]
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

export type ParticipantRankDto = {
  puuid: string
  rank: RankBriefDto | null
  flexRank: RankBriefDto | null
}

export type MatchRanksDto = {
  ranks: ParticipantRankDto[]
  complete: boolean
}

export type TeammateGameDto = {
  win: boolean
  championKey: string
  championName: string
  mateChampionKey: string
  mateChampionName: string
  mateKills: number
  mateDeaths: number
  mateAssists: number
}

export type TeammateStatsDto = {
  puuid: string
  gameName: string
  tagLine: string
  profileIconId: number
  summonerLevel: number
  games: number
  wins: number
  together: TeammateGameDto[]
  rank: RankBriefDto | null
  flexRank: RankBriefDto | null
}

type RecentDto = {
  summary: RecentSummaryDto
  champions: ChampionStatsDto[]
  teammates: TeammateStatsDto[]
}

const playersPath = '/api/players'
const matchesPath = '/api/matches'
const quiet = { toastError: false }

export function getPlayerProfile(player: PlayerRef) {
  return apiGet<PlayerProfileDto>(
    `${playersPath}/${player.region}/${encodeURIComponent(player.gameName)}/${encodeURIComponent(player.tagLine)}`,
    undefined,
    quiet,
  )
}

export function refreshPlayer(region: Region, puuid: string) {
  return apiPost<PlayerProfileDto>(`${playersPath}/${region}/${encodeURIComponent(puuid)}/refresh`, undefined, quiet)
}

export function getPlayerMatches(region: Region, puuid: string, queueId: number | null, start: number) {
  return apiGet<MatchPageDto>(
    `${playersPath}/${region}/${encodeURIComponent(puuid)}/matches`,
    { queue: queueId ?? undefined, start },
    quiet,
  )
}

const recentRequests = new Map<string, Promise<RecentDto>>()

function getRecent(region: Region, puuid: string) {
  const key = `${region}/${puuid}`
  const cached = recentRequests.get(key)
  if (cached) return cached
  const request = apiGet<RecentDto>(`${playersPath}/${region}/${encodeURIComponent(puuid)}/recent`, undefined, quiet)
  recentRequests.set(key, request)
  request.catch(() => recentRequests.delete(key))
  return request
}

export function forgetRecent(region: Region, puuid: string) {
  recentRequests.delete(`${region}/${puuid}`)
}

export async function getRecentSummary(region: Region, puuid: string) {
  return (await getRecent(region, puuid)).summary
}

export async function getChampionStats(region: Region, puuid: string) {
  return (await getRecent(region, puuid)).champions
}

export async function getTeammates(region: Region, puuid: string) {
  return (await getRecent(region, puuid)).teammates
}

export function getMastery(region: Region, puuid: string) {
  return apiGet<MasteryDto[]>(`${playersPath}/${region}/${encodeURIComponent(puuid)}/mastery`, undefined, quiet)
}

export function getMatchTimeline(region: Region, matchId: string) {
  return apiGet<TimelineDto>(`${matchesPath}/${region}/${encodeURIComponent(matchId)}/timeline`, undefined, quiet)
}

export function getTeammateRanks(region: Region, puuid: string) {
  return apiGet<MatchRanksDto>(`${playersPath}/${region}/${encodeURIComponent(puuid)}/teammates/ranks`, undefined, quiet)
}

export type RankSnapshotDto = {
  queue: RankedQueue
  tier: Tier
  division: Division | null
  leaguePoints: number
  wins: number
  losses: number
  capturedAt: string
}

export function getRankHistory(region: Region, puuid: string) {
  return apiGet<RankSnapshotDto[]>(`${playersPath}/${region}/${encodeURIComponent(puuid)}/rank-history`, undefined, quiet)
}

export function getMatchRanks(region: Region, matchId: string) {
  return apiGet<MatchRanksDto>(`${matchesPath}/${region}/${encodeURIComponent(matchId)}/ranks`, undefined, quiet)
}
