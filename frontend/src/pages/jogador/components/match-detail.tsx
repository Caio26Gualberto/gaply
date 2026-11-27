import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { Region } from '../../../components/app-riot-id-search'
import { useLoaded } from '../hooks/use-loaded'
import { formatCompact } from '../lol-format'
import { getMatchRanks } from '../services/jogador-service'
import type { MatchDto } from '../services/jogador-service'
import { LaneDuels } from './lane-duels'
import { TabBar } from './tab-bar'
import { tabPanelProps } from './tab-ids'
import { TeamComparison } from './team-comparison'
import { TimelinePanel } from './timeline-panel'

type DetailTab = 'scoreboard' | 'timeline'

function teamGold(match: MatchDto) {
  const total = (teamId: number) =>
    match.participants.filter((p) => p.teamId === teamId).reduce((sum, p) => sum + p.goldEarned, 0)
  const blueValue = total(100)
  const redValue = total(200)
  return { blueValue, redValue, blue: formatCompact(blueValue), red: formatCompact(redValue) }
}

type MatchDetailProps = {
  region: Region
  match: MatchDto
  selfPuuid: string
}

export function MatchDetail({ region, match, selfPuuid }: MatchDetailProps) {
  const { t } = useTranslation('jogador')
  const [tab, setTab] = useState<DetailTab>('scoreboard')
  const ranksLoader = useCallback(() => getMatchRanks(region, match.matchId), [region, match.matchId])
  const { data: ranks, loading: ranksLoading } = useLoaded(ranksLoader)
  const participants = useMemo(() => {
    if (!ranks) return match.participants
    const byPuuid = new Map(ranks.ranks.map((item) => [item.puuid, item.rank]))
    return match.participants.map((p) => (byPuuid.has(p.puuid) ? { ...p, rank: byPuuid.get(p.puuid) ?? null } : p))
  }, [match.participants, ranks])
  const idPrefix = `detail-${match.matchId}`

  return (
    <div className="flex flex-col gap-4">
      <TabBar
        label={t('detail.label')}
        idPrefix={idPrefix}
        size="sm"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'scoreboard', label: t('detail.scoreboard') },
          { value: 'timeline', label: t('detail.timeline') },
        ]}
      />

      {tab === 'scoreboard' ? (
        <div {...tabPanelProps(idPrefix, 'scoreboard')} className="flex flex-col gap-3.5">
          <TeamComparison teams={match.teams} gold={teamGold(match)} />
          <LaneDuels participants={participants} selfPuuid={selfPuuid} ranksLoading={ranksLoading} />
        </div>
      ) : (
        <div {...tabPanelProps(idPrefix, 'timeline')}>
          <TimelinePanel region={region} matchId={match.matchId} />
        </div>
      )}
    </div>
  )
}
