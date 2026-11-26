import { useTranslation } from 'react-i18next'

import { formatCompact } from '../lol-format'

type GoldChartProps = {
  values: number[]
}

const width = 800
const height = 200
const padding = 10

export function GoldChart({ values }: GoldChartProps) {
  const { t } = useTranslation('jogador')
  const limit = Math.max(1000, ...values.map((value) => Math.abs(value)))
  const step = values.length > 1 ? width / (values.length - 1) : width
  const y = (value: number) => height / 2 - (value / limit) * (height / 2 - padding)
  const points = values.map((value, index) => `${(index * step).toFixed(1)},${y(value).toFixed(1)}`).join(' ')
  const last = values[values.length - 1] ?? 0

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label={t('timeline.goldChartLabel', { minutes: values.length - 1, value: formatCompact(last) })}
    >
      <line x1="0" y1={height / 2} x2={width} y2={height / 2} className="stroke-input" strokeWidth="1" />
      <line x1="0" y1={padding} x2={width} y2={padding} className="stroke-border" strokeWidth="1" />
      <line x1="0" y1={height - padding} x2={width} y2={height - padding} className="stroke-border" strokeWidth="1" />
      <polyline
        points={points}
        fill="none"
        className="stroke-primary"
        strokeWidth="2.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <text x="4" y={padding + 14} className="fill-subtle-foreground text-[11px]">
        +{formatCompact(limit)}
      </text>
      <text x="4" y={height - padding - 4} className="fill-subtle-foreground text-[11px]">
        -{formatCompact(limit)}
      </text>
    </svg>
  )
}
