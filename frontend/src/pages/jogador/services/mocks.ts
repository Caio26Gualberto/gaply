import type { Position } from './jogador-service'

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
