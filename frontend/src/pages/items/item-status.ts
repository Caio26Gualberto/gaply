import type { AppStatusTone } from '../../components/app-status-badge'
import { currentLanguage } from '../../i18n'
import type { Translate } from '../../i18n/translate'

export const ItemStatus = {
  draft: 0,
  active: 1,
  archived: 2,
} as const

export type ItemStatusValue = (typeof ItemStatus)[keyof typeof ItemStatus]

const statusKey: Record<ItemStatusValue, string> = {
  [ItemStatus.draft]: 'draft',
  [ItemStatus.active]: 'active',
  [ItemStatus.archived]: 'archived',
}

const statusTone: Record<ItemStatusValue, AppStatusTone> = {
  [ItemStatus.draft]: 'neutral',
  [ItemStatus.active]: 'success',
  [ItemStatus.archived]: 'warning',
}

export function itemStatusLabel(t: Translate, status: number): string {
  const key = statusKey[status as ItemStatusValue]
  return key ? t(`items:status.${key}`) : String(status)
}

export function itemStatusTone(status: number): AppStatusTone {
  return statusTone[status as ItemStatusValue] ?? 'neutral'
}

const timeZone = 'America/Sao_Paulo'

function toDate(iso: string | null): Date | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(iso: string | null): string {
  const date = toDate(iso)
  return date ? date.toLocaleDateString(currentLanguage(), { dateStyle: 'short', timeZone }) : '--'
}

export function formatDateTime(iso: string | null): string {
  const date = toDate(iso)
  return date ? date.toLocaleString(currentLanguage(), { dateStyle: 'short', timeStyle: 'short', timeZone }) : '--'
}
