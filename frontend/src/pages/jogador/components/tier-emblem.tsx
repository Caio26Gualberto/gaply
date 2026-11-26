import { cn } from '../../../lib/utils'
import type { Tier } from '../services/jogador-service'

type TierEmblemProps = {
  tier: Tier
  className?: string
}

export function TierEmblem({ tier, className }: TierEmblemProps) {
  return (
    <img
      src={`/ranked/${tier.toLowerCase()}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('shrink-0 object-contain', className)}
    />
  )
}
