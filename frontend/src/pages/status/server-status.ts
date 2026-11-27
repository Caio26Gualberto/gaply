import { currentLanguage } from '../../i18n'
import type { DayState, IncidentLevel, ServerState } from './services/status-service'

export const dayBarClass: Record<DayState, string> = {
  none: 'bg-accent',
  ok: 'bg-success/80',
  maintenance: 'bg-info',
  warning: 'bg-warning',
  critical: 'bg-destructive',
}

export const stateDotClass: Record<ServerState, string> = {
  unknown: 'bg-subtle-foreground',
  ok: 'bg-success',
  maintenance: 'bg-info',
  warning: 'bg-warning',
  critical: 'bg-destructive',
}

export const stateTextClass: Record<ServerState, string> = {
  unknown: 'text-subtle-foreground',
  ok: 'text-success',
  maintenance: 'text-info',
  warning: 'text-warning',
  critical: 'text-destructive',
}

export const levelStripeClass: Record<IncidentLevel, string> = {
  info: 'border-l-input',
  scheduled: 'border-l-info',
  maintenance: 'border-l-info',
  warning: 'border-l-warning',
  critical: 'border-l-destructive',
}

export const levelTextClass: Record<IncidentLevel, string> = {
  info: 'text-muted-foreground',
  scheduled: 'text-info',
  maintenance: 'text-info',
  warning: 'text-warning',
  critical: 'text-destructive',
}

export const levelBannerClass: Record<Exclude<IncidentLevel, 'info'>, string> = {
  scheduled: 'bg-info/12 text-info',
  maintenance: 'bg-info/12 text-info',
  warning: 'bg-warning/12 text-warning',
  critical: 'bg-destructive/14 text-destructive',
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(currentLanguage(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDay(date: Date) {
  return date.toLocaleDateString(currentLanguage(), { day: '2-digit', month: 'short' })
}

export function formatLongDay(iso: string) {
  return new Date(iso).toLocaleDateString(currentLanguage(), { day: '2-digit', month: 'long', year: 'numeric' })
}

export function durationMinutes(fromIso: string, toIso: string) {
  return Math.max(1, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60_000))
}
