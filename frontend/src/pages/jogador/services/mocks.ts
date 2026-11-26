import type {
  ChampionStatsDto,
  Division,
  MasteryDto,
  MatchDto,
  MatchPageDto,
  ParticipantDto,
  PlayerProfileDto,
  PlayerRef,
  Position,
  RecentSummaryDto,
  TeamId,
  Tier,
  TimelineDto,
} from './jogador-service'

const mockDelayMs = 350

export function respond<T>(data: T): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(data), mockDelayMs))
}

const selfPuuid = 'mock-self'

let currentSelf: PlayerRef = { region: 'br', gameName: '', tagLine: '' }

type Line = [
  champion: string,
  name: string,
  tag: string,
  tier: Tier,
  division: Division | null,
  level: number,
  kills: number,
  deaths: number,
  assists: number,
  damage: number,
  gold: number,
  cs: number,
  vision: number,
]

const positions: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

export function mockChampionKey(name: string) {
  return name.replace(/[^A-Za-z]/g, '')
}

type Kit = {
  items: number[]
  summonerSpells: [string, string]
  keystoneIcon: string
  secondaryStyleIcon: string
}

export const mockKits: Record<Position, Kit> = {
  TOP: {
    items: [3071, 3047, 6610, 3053, 3065, 0, 3340],
    summonerSpells: ['SummonerFlash', 'SummonerTeleport'],
    keystoneIcon: 'perk-images/Styles/Precision/Conqueror/Conqueror.png',
    secondaryStyleIcon: 'perk-images/Styles/7204_Resolve.png',
  },
  JUNGLE: {
    items: [6610, 3111, 3071, 3053, 0, 0, 3364],
    summonerSpells: ['SummonerFlash', 'SummonerSmite'],
    keystoneIcon: 'perk-images/Styles/Precision/Conqueror/Conqueror.png',
    secondaryStyleIcon: 'perk-images/Styles/7200_Domination.png',
  },
  MIDDLE: {
    items: [6655, 3020, 3089, 3135, 3157, 0, 3340],
    summonerSpells: ['SummonerFlash', 'SummonerDot'],
    keystoneIcon: 'perk-images/Styles/Domination/Electrocute/Electrocute.png',
    secondaryStyleIcon: 'perk-images/Styles/7202_Sorcery.png',
  },
  BOTTOM: {
    items: [6672, 3006, 3031, 3094, 0, 0, 3363],
    summonerSpells: ['SummonerFlash', 'SummonerHeal'],
    keystoneIcon: 'perk-images/Styles/Precision/LethalTempo/LethalTempoTemp.png',
    secondaryStyleIcon: 'perk-images/Styles/7203_Whimsy.png',
  },
  UTILITY: {
    items: [3190, 3047, 3109, 3075, 0, 0, 3364],
    summonerSpells: ['SummonerFlash', 'SummonerExhaust'],
    keystoneIcon: 'perk-images/Styles/Resolve/VeteranAftershock/VeteranAftershock.png',
    secondaryStyleIcon: 'perk-images/Styles/7203_Whimsy.png',
  },
}

const blueBase: Line[] = [
  ['Garen', 'Rexxar', 'BR1', 'DIAMOND', 'III', 16, 5, 6, 7, 21840, 12100, 198, 14],
  ['Lee Sin', 'Pipoca', '777', 'DIAMOND', 'II', 15, 6, 4, 12, 18210, 11400, 164, 31],
  ['Ahri', '__self__', '', 'DIAMOND', 'II', 18, 12, 3, 8, 32410, 14600, 213, 24],
  ['Jinx', 'Nuvem', 'BR2', 'DIAMOND', 'I', 16, 8, 5, 9, 27930, 13200, 241, 12],
  ['Thresh', 'Ze Mago', 'BR1', 'DIAMOND', 'III', 14, 1, 4, 21, 8120, 8900, 32, 68],
]

const redBase: Line[] = [
  ['Darius', 'Sombra', 'BR1', 'DIAMOND', 'II', 15, 6, 7, 3, 19870, 11000, 176, 11],
  ['Viego', 'Tigrao', 'BR1', 'MASTER', null, 14, 5, 6, 6, 15430, 10200, 151, 27],
  ['Syndra', 'Ventania', '0101', 'DIAMOND', 'II', 15, 4, 8, 5, 22150, 10800, 198, 16],
  ['Ezreal', 'K1ra', 'BR1', 'DIAMOND', 'I', 14, 4, 7, 4, 17660, 10100, 202, 10],
  ['Leona', 'Baixinho', 'BR1', 'EMERALD', 'I', 12, 0, 5, 8, 6040, 7300, 28, 54],
]

type GameSeed = {
  queueId: number
  hoursAgo: number
  durationSeconds: number
  selfChampion: string
  selfKda: [number, number, number]
  win: boolean
  multiKill: number
}

const games: GameSeed[] = [
  { queueId: 420, hoursAgo: 2, durationSeconds: 1864, selfChampion: 'Ahri', selfKda: [12, 3, 8], win: true, multiKill: 3 },
  { queueId: 420, hoursAgo: 3, durationSeconds: 1671, selfChampion: 'Lux', selfKda: [4, 7, 9], win: false, multiKill: 1 },
  { queueId: 440, hoursAgo: 26, durationSeconds: 1456, selfChampion: 'Ahri', selfKda: [9, 2, 11], win: true, multiKill: 2 },
  { queueId: 420, hoursAgo: 28, durationSeconds: 2140, selfChampion: 'Syndra', selfKda: [7, 4, 14], win: true, multiKill: 1 },
  { queueId: 450, hoursAgo: 50, durationSeconds: 1102, selfChampion: 'Ezreal', selfKda: [11, 9, 23], win: false, multiKill: 2 },
  { queueId: 420, hoursAgo: 52, durationSeconds: 1752, selfChampion: 'Orianna', selfKda: [6, 1, 15], win: true, multiKill: 2 },
  { queueId: 420, hoursAgo: 75, durationSeconds: 1982, selfChampion: 'Ahri', selfKda: [5, 6, 7], win: false, multiKill: 1 },
  { queueId: 400, hoursAgo: 98, durationSeconds: 1544, selfChampion: 'Viktor', selfKda: [8, 5, 6], win: true, multiKill: 1 },
  { queueId: 420, hoursAgo: 100, durationSeconds: 2011, selfChampion: 'Syndra', selfKda: [3, 5, 4], win: false, multiKill: 1 },
  { queueId: 440, hoursAgo: 124, durationSeconds: 1823, selfChampion: 'Ahri', selfKda: [10, 4, 9], win: true, multiKill: 4 },
  { queueId: 420, hoursAgo: 148, durationSeconds: 1695, selfChampion: 'Lux', selfKda: [2, 6, 12], win: false, multiKill: 1 },
  { queueId: 450, hoursAgo: 150, durationSeconds: 1230, selfChampion: 'Jinx', selfKda: [14, 8, 19], win: true, multiKill: 3 },
  { queueId: 420, hoursAgo: 172, durationSeconds: 1902, selfChampion: 'Orianna', selfKda: [6, 3, 10], win: true, multiKill: 1 },
  { queueId: 420, hoursAgo: 196, durationSeconds: 1768, selfChampion: 'Ahri', selfKda: [9, 7, 6], win: false, multiKill: 2 },
]

function participant(line: Line, teamId: TeamId, index: number, self: PlayerRef, seed: GameSeed): ParticipantDto {
  const isSelf = line[1] === '__self__'
  const [kills, deaths, assists] = isSelf ? seed.selfKda : [line[6], line[7], line[8]]
  const championName = isSelf ? seed.selfChampion : line[0]
  const kit = mockKits[positions[index]]
  return {
    puuid: isSelf ? selfPuuid : `mock-${line[1]}`,
    gameName: isSelf ? self.gameName : line[1],
    tagLine: isSelf ? self.tagLine : line[2],
    teamId,
    position: positions[index],
    championKey: mockChampionKey(championName),
    championName,
    champLevel: line[5],
    kills,
    deaths,
    assists,
    totalDamageDealtToChampions: line[9],
    goldEarned: line[10],
    totalMinionsKilled: Math.round((seed.queueId === 450 ? line[11] / 4 : line[11]) * (seed.durationSeconds / 1864)),
    visionScore: seed.queueId === 450 ? Math.round(line[12] / 6) : line[12],
    items: kit.items,
    summonerSpells: kit.summonerSpells,
    keystoneIcon: kit.keystoneIcon,
    secondaryStyleIcon: kit.secondaryStyleIcon,
    largestMultiKill: isSelf ? seed.multiKill : 1,
    rank: { tier: line[3], division: line[4] },
  }
}

function buildMatch(seed: GameSeed, index: number, self: PlayerRef): MatchDto {
  const blueWins = seed.win
  const blue = blueBase.map((line, i) => participant(line, 100, i, self, seed))
  const red = redBase.map((line, i) => participant(line, 200, i, self, seed))
  const sum = (list: ParticipantDto[]) =>
    Math.max(
      list.reduce((total, p) => total + p.kills, 0),
      ...list.map((p) => p.kills + p.assists),
    )
  return {
    matchId: `BR1_${3100000000 - index}`,
    queueId: seed.queueId,
    gameEndTimestamp: new Date(Date.now() - seed.hoursAgo * 3_600_000).toISOString(),
    gameDurationSeconds: seed.durationSeconds,
    teams: [
      { teamId: 100, win: blueWins, kills: sum(blue), towers: blueWins ? 9 : 3, dragons: blueWins ? 3 : 1, heralds: 0, barons: blueWins ? 1 : 0 },
      { teamId: 200, win: !blueWins, kills: sum(red), towers: blueWins ? 3 : 9, dragons: blueWins ? 1 : 3, heralds: 1, barons: blueWins ? 0 : 1 },
    ],
    participants: [...blue, ...red],
  }
}

export function mockProfile(player: PlayerRef): PlayerProfileDto {
  currentSelf = player
  return {
    puuid: selfPuuid,
    gameName: player.gameName,
    tagLine: player.tagLine,
    region: player.region,
    profileIconId: 4568,
    summonerLevel: 412,
    updatedAt: new Date(Date.now() - 3 * 60_000).toISOString(),
    ranks: [
      { queue: 'RANKED_SOLO_5x5', tier: 'DIAMOND', division: 'II', leaguePoints: 64, wins: 87, losses: 63 },
      { queue: 'RANKED_FLEX_SR', tier: 'EMERALD', division: 'I', leaguePoints: 12, wins: 22, losses: 20 },
    ],
    inGameSince: new Date(Date.now() - (12 * 60 + 40) * 1000).toISOString(),
  }
}

export function mockMatches(_puuid: string, queueId: number | null, start: number, count: number): MatchPageDto {
  const all = games
    .map((seed, index) => buildMatch(seed, index, currentSelf))
    .filter((match) => queueId === null || match.queueId === queueId)
  return { items: all.slice(start, start + count), hasMore: start + count < all.length }
}

export function mockRecentSummary(_puuid: string): RecentSummaryDto {
  return {
    results: [true, false, true, true, false, true, false, true, true, true, false, true, true, false, true, true, false, false, true, true],
    kills: 142,
    deaths: 80,
    assists: 132,
    positions: [
      { position: 'MIDDLE', games: 14 },
      { position: 'UTILITY', games: 4 },
      { position: 'BOTTOM', games: 2 },
    ],
  }
}

export function mockChampionStats(_puuid: string): ChampionStatsDto[] {
  return [
    { championKey: mockChampionKey('Ahri'), championName: 'Ahri', games: 8, wins: 6, kills: 74, deaths: 30, assists: 70 },
    { championKey: mockChampionKey('Syndra'), championName: 'Syndra', games: 4, wins: 2, kills: 27, deaths: 18, assists: 29 },
    { championKey: mockChampionKey('Orianna'), championName: 'Orianna', games: 3, wins: 2, kills: 18, deaths: 7, assists: 20 },
    { championKey: mockChampionKey('Lux'), championName: 'Lux', games: 3, wins: 1, kills: 10, deaths: 20, assists: 31 },
    { championKey: mockChampionKey('Ezreal'), championName: 'Ezreal', games: 2, wins: 1, kills: 13, deaths: 9, assists: 21 },
  ]
}

export function mockMastery(_puuid: string): MasteryDto[] {
  return [
    { championKey: mockChampionKey('Ahri'), championName: 'Ahri', level: 42, points: 512340 },
    { championKey: mockChampionKey('Syndra'), championName: 'Syndra', level: 18, points: 201120 },
    { championKey: mockChampionKey('Lux'), championName: 'Lux', level: 12, points: 148900 },
    { championKey: mockChampionKey('Orianna'), championName: 'Orianna', level: 9, points: 98410 },
    { championKey: mockChampionKey('Ezreal'), championName: 'Ezreal', level: 7, points: 76200 },
    { championKey: mockChampionKey('Viktor'), championName: 'Viktor', level: 6, points: 61050 },
    { championKey: mockChampionKey('Zed'), championName: 'Zed', level: 5, points: 44880 },
    { championKey: mockChampionKey('Thresh'), championName: 'Thresh', level: 5, points: 40120 },
    { championKey: mockChampionKey('Jinx'), championName: 'Jinx', level: 4, points: 33900 },
    { championKey: mockChampionKey('Garen'), championName: 'Garen', level: 3, points: 21700 },
  ]
}

export function mockTimeline(_matchId: string): TimelineDto {
  return {
    goldDiffByMinute: [
      0, 0, 50, 120, -80, 150, 300, 420, 380, 900, 1200, 1100, 900, 1500, 800, 400, -300, -600, -200, 500, 1400, 2100,
      2600, 2400, 3100, 3900, 4200, 4100, 4800, 5600, 6200, 6800,
    ],
    events: [
      { atSeconds: 192, type: 'FIRST_BLOOD', teamId: 100 },
      { atSeconds: 520, type: 'DRAGON', teamId: 100 },
      { atSeconds: 845, type: 'HERALD', teamId: 200 },
      { atSeconds: 1050, type: 'TOWER', teamId: 200 },
      { atSeconds: 1490, type: 'BARON', teamId: 100 },
      { atSeconds: 1864, type: 'NEXUS', teamId: 100 },
    ],
  }
}
