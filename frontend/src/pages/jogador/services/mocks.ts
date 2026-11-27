import type { MasteryDto, Position } from './jogador-service'

const mockDelayMs = 350

export function respond<T>(data: T): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(data), mockDelayMs))
}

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
