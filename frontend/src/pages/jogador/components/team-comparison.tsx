import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'
import type { TeamDto } from '../services/jogador-service'

type TeamComparisonProps = {
  teams: TeamDto[]
  gold?: { blue: string; red: string; blueValue: number; redValue: number }
}

type Stat = { labelKey: string; blue: number; red: number; blueText?: string; redText?: string }

function share(value: number, other: number) {
  const total = value + other
  return total === 0 ? '50%' : `${Math.round((value / total) * 100)}%`
}

export function TeamComparison({ teams, gold }: TeamComparisonProps) {
  const { t } = useTranslation('jogador')
  const blue = teams.find((team) => team.teamId === 100)
  const red = teams.find((team) => team.teamId === 200)
  if (!blue || !red) return null

  const stats: Stat[] = [
    { labelKey: 'teamStats.kills', blue: blue.kills, red: red.kills },
    ...(gold
      ? [{ labelKey: 'teamStats.gold', blue: gold.blueValue, red: gold.redValue, blueText: gold.blue, redText: gold.red }]
      : []),
    { labelKey: 'teamStats.towers', blue: blue.towers, red: red.towers },
    { labelKey: 'teamStats.dragons', blue: blue.dragons, red: red.dragons },
    { labelKey: 'teamStats.barons', blue: blue.barons, red: red.barons },
  ]

  return (
    <div className="grid grid-cols-1 items-center gap-4 border bg-card p-4 md:grid-cols-[minmax(0,1fr)_380px_minmax(0,1fr)]">
      <div className="flex flex-col gap-0.5">
        <span className={cn('font-display text-[22px] font-bold', blue.win ? 'text-win' : 'text-loss')}>
          {blue.win ? t('result.winUpper') : t('result.lossUpper')}
        </span>
        <span className="text-[13px] font-medium text-team-blue">{t('team.blue')}</span>
      </div>

      <dl className="flex flex-col gap-2">
        {stats.map((stat) => (
          <div
            key={stat.labelKey}
            className="grid grid-cols-[48px_minmax(0,1fr)_72px_minmax(0,1fr)_48px] items-center gap-2 text-xs"
          >
            <dd className="text-right font-semibold">{stat.blueText ?? stat.blue}</dd>
            <span aria-hidden="true" className="flex h-1.5 justify-end bg-accent">
              <span className="h-1.5 bg-team-blue" style={{ width: share(stat.blue, stat.red) }} />
            </span>
            <dt className="text-center text-muted-foreground">{t(stat.labelKey)}</dt>
            <span aria-hidden="true" className="h-1.5 bg-accent">
              <span className="block h-1.5 bg-team-red" style={{ width: share(stat.red, stat.blue) }} />
            </span>
            <dd className="font-semibold">{stat.redText ?? stat.red}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-0.5 md:items-end">
        <span className={cn('font-display text-[22px] font-bold', red.win ? 'text-win' : 'text-loss')}>
          {red.win ? t('result.winUpper') : t('result.lossUpper')}
        </span>
        <span className="text-[13px] font-medium text-team-red">{t('team.red')}</span>
      </div>
    </div>
  )
}
