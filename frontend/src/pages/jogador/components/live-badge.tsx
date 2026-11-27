import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { usePolling } from '../../../hooks/use-polling'
import { formatDuration } from '../lol-format'

type LiveBadgeProps = {
  to: string
  since: string | null
}

export function LiveBadge({ to, since }: LiveBadgeProps) {
  const { t } = useTranslation('jogador')
  const [now, setNow] = useState(() => Date.now())
  usePolling(() => setNow(Date.now()), 1000)
  const elapsed = since ? Math.max(0, (now - new Date(since).getTime()) / 1000) : 0

  return (
    <Link
      to={to}
      className="mb-1.5 flex min-h-10 items-center gap-2.5 border border-highlight bg-highlight/10 px-4 font-display text-[13px] font-bold tracking-[0.06em] text-highlight uppercase outline-none hover:bg-highlight/20 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span aria-hidden="true" className="size-2 rounded-full bg-highlight motion-safe:animate-pulse" />
      {t('live.badge', { time: formatDuration(elapsed) })}
    </Link>
  )
}
