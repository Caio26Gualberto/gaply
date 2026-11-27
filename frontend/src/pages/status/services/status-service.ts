import { apiGet } from '../../../api/base-service'
import type { Region } from '../../../components/app-riot-id-search'

export type IncidentLevel = 'info' | 'scheduled' | 'maintenance' | 'warning' | 'critical'
export type DayState = 'none' | 'ok' | 'maintenance' | 'warning' | 'critical'
export type ServerState = 'unknown' | 'ok' | 'maintenance' | 'warning' | 'critical'

export type ServerIncidentDto = {
  id: number
  region: Region
  level: IncidentLevel
  title: string
  updates: { at: string; text: string }[]
  platforms: string[]
  startedAt: string
  resolvedAt: string | null
}

export type ServerRegionStatusDto = {
  region: Region
  state: ServerState
  trackedSince: string | null
  checkedAt: string | null
  days: DayState[]
}

export type ServerStatusOverviewDto = {
  servers: ServerRegionStatusDto[]
  active: ServerIncidentDto[]
  resolved: ServerIncidentDto[]
}

const statusPath = '/api/status'
const quiet = { toastError: false }

export function getServerStatus(language: string) {
  return apiGet<ServerStatusOverviewDto>(statusPath, { lang: language }, quiet)
}

export function getServerAlerts(region: Region, language: string) {
  return apiGet<ServerIncidentDto[]>(`${statusPath}/${region}/alerts`, { lang: language }, quiet)
}
