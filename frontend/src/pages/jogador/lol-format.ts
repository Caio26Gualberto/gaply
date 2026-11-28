import type { TFunction } from 'i18next'

import { currentLanguage } from '../../i18n'
import { tiers } from './services/jogador-service'
import type { Division, Position, Tier } from './services/jogador-service'

export const tierTextClass: Record<Tier, string> = {
  IRON: 'text-tier-iron',
  BRONZE: 'text-tier-bronze',
  SILVER: 'text-tier-silver',
  GOLD: 'text-tier-gold',
  PLATINUM: 'text-tier-platinum',
  EMERALD: 'text-tier-emerald',
  DIAMOND: 'text-tier-diamond',
  MASTER: 'text-tier-master',
  GRANDMASTER: 'text-tier-grandmaster',
  CHALLENGER: 'text-tier-challenger',
}

export function rankLabel(t: TFunction, tier: Tier, division: Division | null) {
  const name = t(`jogador:tier.${tier}`)
  return division ? `${name} ${division}` : name
}

export const queueFilters = [null, 420, 440, 450, 400] as const

export function queueLabel(t: TFunction, queueId: number) {
  return t(`jogador:queue.${queueId}`, { defaultValue: t('jogador:queue.other') })
}

export function positionLabel(t: TFunction, position: Position) {
  return t(`jogador:position.${position}`)
}

export const multiKillKey: Record<number, string> = {
  2: 'jogador:multiKill.double',
  3: 'jogador:multiKill.triple',
  4: 'jogador:multiKill.quadra',
  5: 'jogador:multiKill.penta',
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export function formatRelative(iso: string) {
  const diffSeconds = (new Date(iso).getTime() - Date.now()) / 1000
  const format = new Intl.RelativeTimeFormat(currentLanguage(), { numeric: 'auto' })
  for (const [unit, size] of relativeUnits) {
    if (Math.abs(diffSeconds) >= size) return format.format(Math.round(diffSeconds / size), unit)
  }
  return format.format(0, 'minute')
}

export function formatNumber(value: number) {
  return value.toLocaleString(currentLanguage())
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat(currentLanguage(), { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

export function formatPercent(fraction: number) {
  return new Intl.NumberFormat(currentLanguage(), { style: 'percent', maximumFractionDigits: 0 }).format(fraction)
}

export function formatDecimal(value: number, digits = 2) {
  return value.toLocaleString(currentLanguage(), { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function kdaRatio(t: TFunction, kills: number, deaths: number, assists: number) {
  if (deaths === 0) return t('jogador:kda.perfect')
  return t('jogador:kda.ratio', { value: formatDecimal((kills + assists) / deaths) })
}

export function winRate(wins: number, losses: number) {
  const games = wins + losses
  return games === 0 ? 0 : wins / games
}

const divisionOffset: Record<Division, number> = { IV: 0, III: 100, II: 200, I: 300 }
const divisionsAscending: Division[] = ['IV', 'III', 'II', 'I']
const apexIndex = tiers.indexOf('MASTER')

export const apexValue = apexIndex * 400

export function rankValue(tier: Tier, division: Division | null, leaguePoints: number) {
  const index = tiers.indexOf(tier)
  if (index >= apexIndex) return apexValue + leaguePoints
  return index * 400 + (division ? divisionOffset[division] : 0) + leaguePoints
}

export function rankFloor(value: number): { tier: Tier; division: Division | null } {
  if (value >= apexValue) return { tier: 'MASTER', division: null }
  const index = Math.max(0, Math.floor(value / 400))
  return { tier: tiers[index], division: divisionsAscending[Math.floor((value - index * 400) / 100)] ?? 'IV' }
}

export function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString(currentLanguage(), { day: '2-digit', month: '2-digit' })
}
