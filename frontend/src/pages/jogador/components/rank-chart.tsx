import type { KeyboardEvent, PointerEvent } from 'react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '../../../lib/utils'
import { apexValue, formatShortDate, rankFloor, rankLabel, rankValue, tierTextClass } from '../lol-format'
import { tiers } from '../services/jogador-service'
import type { RankSnapshotDto, Tier } from '../services/jogador-service'

type RankChartProps = {
  snapshots: RankSnapshotDto[]
  from: number
  to: number
}

const height = 260
const padding = { left: 92, right: 14, top: 14, bottom: 26 }
const minSpan = 120
const maxDivisionLines = 8
const drawDelayMs = 300
const drawMs = 1200

export function RankChart({ snapshots, from, to }: RankChartProps) {
  const { t } = useTranslation('jogador')
  const boxRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  const [active, setActive] = useState<number | null>(null)

  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  const values = snapshots.map((snapshot) => rankValue(snapshot.tier, snapshot.division, snapshot.leaguePoints))
  const rawLow = Math.min(...values)
  const rawHigh = Math.max(...values)
  const extra = Math.max(0, minSpan - (rawHigh - rawLow)) / 2 + 20
  const low = Math.max(0, rawLow - extra)
  const high = rawHigh + extra

  const left = width < 480 ? 64 : padding.left
  const x = (time: number) => left + ((time - from) / Math.max(1, to - from)) * (width - left - padding.right)
  const y = (value: number) => padding.top + ((high - value) / (high - low)) * (height - padding.top - padding.bottom)
  const times = snapshots.map((snapshot) => new Date(snapshot.capturedAt).getTime())

  const divisionLines = rangeStep(Math.ceil(low / 100) * 100, Math.min(high, apexValue - 1), 100)
  const tierOnly = divisionLines.length > maxDivisionLines
  const ladderLines = tierOnly ? rangeStep(Math.ceil(low / 400) * 400, Math.min(high, apexValue - 1), 400) : divisionLines
  const apexLines = rangeStep(Math.max(apexValue, Math.ceil(low / 100) * 100), high, 100)
  const apexStep = apexLines.length > maxDivisionLines ? 400 : 100
  const lines = [...ladderLines, ...apexLines.filter((value) => (value - apexValue) % apexStep === 0)]

  const lead = snapshots[snapshots.length - 1]
  const apexTier = [...snapshots].reverse().find((snapshot) => tiers.indexOf(snapshot.tier) >= tiers.indexOf('MASTER'))?.tier ?? 'MASTER'
  const tierColor = (tier: Tier) => `var(--tier-${tier.toLowerCase()})`
  const colorAt = (value: number) => tierColor(value >= apexValue ? apexTier : rankFloor(value).tier)
  const isBoundary = (value: number) => value % 400 === 0 && value <= apexValue
  const plotTop = padding.top
  const plotBottom = height - padding.bottom
  const offsetOf = (value: number) => Math.min(1, Math.max(0, (y(value) - plotTop) / (plotBottom - plotTop)))
  const boundaries = rangeStep(Math.ceil(low / 400) * 400, Math.min(high, apexValue), 400)
    .filter((value) => value > low && value < high)
    .reverse()
  const bands = [
    { offset: 0, color: colorAt(high) },
    ...boundaries.flatMap((value) => [
      { offset: offsetOf(value), color: colorAt(value) },
      { offset: offsetOf(value), color: colorAt(value - 1) },
    ]),
    { offset: 1, color: colorAt(low) },
  ]
  const gradientId = `rank-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const path = values.map((value, index) => `${index ? 'L' : 'M'}${x(times[index]).toFixed(1)} ${y(value).toFixed(1)}`).join(' ')
  const lowestTierFloor = rawLow >= apexValue ? apexValue : Math.floor(rawLow / 400) * 400
  const areaBottom = Math.min(height - padding.bottom, y(lowestTierFloor)).toFixed(1)
  const area = `${path} L${x(times[times.length - 1]).toFixed(1)} ${areaBottom} L${x(times[0]).toFixed(1)} ${areaBottom} Z`
  const ticks = [from, from + (to - from) / 3, from + ((to - from) * 2) / 3, to]

  const nearest = (clientX: number) => {
    const box = boxRef.current
    if (!box) return null
    const offset = clientX - box.getBoundingClientRect().left
    let best = 0
    times.forEach((time, index) => {
      if (Math.abs(x(time) - offset) < Math.abs(x(times[best]) - offset)) best = index
    })
    return best
  }

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => setActive(nearest(event.clientX))
  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const step = event.key === 'ArrowLeft' ? -1 : 1
    setActive((current) => Math.min(snapshots.length - 1, Math.max(0, (current ?? snapshots.length - 1) + (current === null ? 0 : step))))
  }

  const shown = active === null ? null : snapshots[active]
  const previous = active === null || active === 0 ? null : values[active - 1]
  const delta = shown && previous !== null ? values[active!] - previous : null

  return (
    <div ref={boxRef} className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        className="block h-auto w-full touch-pan-y outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        role="img"
        tabIndex={0}
        aria-label={t('elo.chartLabel', {
          count: snapshots.length,
          from: rankLabel(t, snapshots[0].tier, snapshots[0].division),
          to: rankLabel(t, lead.tier, lead.division),
        })}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        <defs>
          <linearGradient id={`${gradientId}-line`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={plotTop} y2={plotBottom}>
            {bands.map((band, index) => (
              <stop key={index} offset={band.offset} stopColor={band.color} />
            ))}
          </linearGradient>
          <linearGradient id={`${gradientId}-fill`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={plotTop} y2={plotBottom}>
            {bands.map((band, index) => (
              <stop key={index} offset={band.offset} stopColor={band.color} stopOpacity={0.26 * (1 - band.offset)} />
            ))}
          </linearGradient>
        </defs>
        {lines.map((value) => {
          const floor = rankFloor(value)
          const boundary = isBoundary(value)
          const label =
            value > apexValue
              ? t('lp', { value: value - apexValue })
              : tierOnly || value === apexValue
                ? t(`tier.${value === apexValue ? apexTier : floor.tier}`)
                : rankLabel(t, floor.tier, floor.division)
          return (
            <g key={value}>
              <line
                x1={left}
                x2={width - padding.right}
                y1={y(value)}
                y2={y(value)}
                className={boundary ? undefined : 'stroke-border'}
                stroke={boundary ? colorAt(value) : undefined}
                strokeOpacity={boundary ? 0.7 : undefined}
                strokeWidth={boundary ? 1.5 : 1}
                strokeDasharray={boundary ? undefined : '3 4'}
              />
              <text
                x={left - 8}
                y={y(value) + 3.5}
                textAnchor="end"
                className="font-display text-[10px] font-semibold"
                fill={colorAt(value)}
              >
                {label}
              </text>
            </g>
          )
        })}
        {ticks.map((time, index) => (
          <text
            key={index}
            x={x(time)}
            y={height - 6}
            textAnchor={index === 0 ? 'start' : index === ticks.length - 1 ? 'end' : 'middle'}
            className="fill-subtle-foreground text-[10px]"
          >
            {formatShortDate(new Date(time).toISOString())}
          </text>
        ))}
        {snapshots.length > 1 && (
          <path
            d={area}
            fill={`url(#${gradientId}-fill)`}
            className="rank-point-in"
            style={{ animationDelay: `${drawDelayMs + drawMs}ms` }}
          />
        )}
        <path
          d={path}
          pathLength={1}
          fill="none"
          stroke={`url(#${gradientId}-line)`}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="rank-line-draw"
        />
        {values.map((value, index) => {
          const last = index === values.length - 1
          const progress = (x(times[index]) - x(times[0])) / Math.max(1, x(times[times.length - 1]) - x(times[0]))
          return (
            <circle
              key={index}
              className="rank-point-in"
              style={{ animationDelay: `${Math.round(drawDelayMs + progress * drawMs)}ms` }}
              cx={x(times[index])}
              cy={y(value)}
              r={index === active ? 5.5 : last ? 4.5 : 3.5}
              fill={last || index === active ? colorAt(value) : 'var(--card)'}
              stroke={colorAt(value)}
              strokeWidth="2"
            />
          )
        })}
      </svg>
      {shown && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 border bg-popover px-2.5 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-md"
          style={{
            left: Math.min(Math.max(0, x(times[active!]) - 90), width - 180),
            top: y(values[active!]) > height / 2 ? y(values[active!]) - 76 : y(values[active!]) + 12,
          }}
        >
          <span className="text-muted-foreground">{formatShortDate(shown.capturedAt)}</span>
          <br />
          <strong className={cn('font-display', tierTextClass[shown.tier])}>
            {rankLabel(t, shown.tier, shown.division)} · {t('lp', { value: shown.leaguePoints })}
          </strong>
          <br />
          {delta === null ? (
            <span className="text-muted-foreground">{t('elo.historyStart')}</span>
          ) : (
            <>
              <span className={delta >= 0 ? 'text-win' : 'text-loss'}>
                {delta >= 0 ? '▲' : '▼'} {t('lp', { value: Math.abs(delta) })}
              </span>{' '}
              <span className="text-muted-foreground">
                {t('elo.since', { date: formatShortDate(snapshots[active! - 1].capturedAt) })}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function rangeStep(start: number, end: number, step: number) {
  const values: number[] = []
  for (let value = start; value <= end; value += step) values.push(value)
  return values
}
