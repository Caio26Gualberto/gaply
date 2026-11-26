import type { Division, PlayerRef, Position, TeamId, Tier } from '../../jogador/services/jogador-service'
import { mockChampionKey, mockKits } from '../../jogador/services/mocks'
import type { LiveGameDto, LiveParticipantDto } from './ao-vivo-service'

export function respond<T>(data: T): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(data), 350))
}

type Line = [champion: string, name: string, tag: string, tier: Tier, division: Division | null, lp: number, wins: number, losses: number]

const positions: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY']

const blue: Line[] = [
  ['Garen', 'Rexxar', 'BR1', 'DIAMOND', 'III', 31, 114, 98],
  ['Lee Sin', 'Pipoca', '777', 'DIAMOND', 'II', 58, 173, 167],
  ['Ahri', '__self__', '', 'DIAMOND', 'II', 64, 87, 63],
  ['Jinx', 'Nuvem', 'BR2', 'DIAMOND', 'I', 12, 105, 83],
  ['Thresh', 'Ze Mago', 'BR1', 'DIAMOND', 'III', 77, 48, 49],
]

const red: Line[] = [
  ['Darius', 'Sombra', 'BR1', 'DIAMOND', 'II', 40, 138, 128],
  ['Viego', 'Tigrao', 'BR1', 'MASTER', null, 231, 251, 161],
  ['Syndra', 'Ventania', '0101', 'DIAMOND', 'II', 22, 87, 87],
  ['Ezreal', 'K1ra', 'BR1', 'DIAMOND', 'I', 88, 122, 108],
  ['Leona', 'Baixinho', 'BR1', 'EMERALD', 'I', 95, 30, 34],
]

function toParticipant(line: Line, teamId: TeamId, index: number, self: PlayerRef): LiveParticipantDto {
  const isSelf = line[1] === '__self__'
  return {
    puuid: isSelf ? 'mock-self' : `mock-${line[1]}`,
    gameName: isSelf ? self.gameName : line[1],
    tagLine: isSelf ? self.tagLine : line[2],
    teamId,
    championKey: mockChampionKey(line[0]),
    championName: line[0],
    summonerSpells: mockKits[positions[index]].summonerSpells,
    keystoneIcon: mockKits[positions[index]].keystoneIcon,
    secondaryStyleIcon: mockKits[positions[index]].secondaryStyleIcon,
    inferredPosition: positions[index],
    rank: { tier: line[3], division: line[4], leaguePoints: line[5], wins: line[6], losses: line[7] },
  }
}

export function mockLiveGame(self: PlayerRef): LiveGameDto {
  return {
    queueId: 420,
    gameStartTime: new Date(Date.now() - (12 * 60 + 40) * 1000).toISOString(),
    bans: [
      ...['Zed', 'Yasuo', 'Master Yi', 'Teemo', 'Vayne'].map((championName) => ({
        teamId: 100 as const,
        championKey: mockChampionKey(championName),
        championName,
      })),
      ...['Kayn', 'Blitzcrank', 'Akali', 'Nautilus', 'Draven'].map((championName) => ({
        teamId: 200 as const,
        championKey: mockChampionKey(championName),
        championName,
      })),
    ],
    participants: [
      ...blue.map((line, index) => toParticipant(line, 100, index, self)),
      ...red.map((line, index) => toParticipant(line, 200, index, self)),
    ],
  }
}
