export const regions = [
  'br',
  'na',
  'lan',
  'las',
  'euw',
  'eune',
  'tr',
  'ru',
  'me',
  'kr',
  'jp',
  'oce',
  'sea',
  'tw',
  'vn',
] as const

export type Region = (typeof regions)[number]

export const defaultRegion: Region = 'br'

export function isRegion(value: string | undefined): value is Region {
  return regions.includes(value as Region)
}

export type RiotId = {
  gameName: string
  tagLine: string
}

export function parseRiotId(raw: string): RiotId | null {
  const [gameName, tagLine, ...rest] = raw.trim().split('#')
  if (rest.length > 0 || !gameName || !tagLine) return null
  const name = gameName.trim()
  const tag = tagLine.trim()
  if (name.length < 3 || name.length > 16 || tag.length < 2 || tag.length > 5) return null
  return { gameName: name, tagLine: tag }
}
