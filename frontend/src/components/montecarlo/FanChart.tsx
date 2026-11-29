import { useState, type PointerEvent } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth'
import type { Band } from '../../utils/monteCarlo'
import { linePath, linear, ticks, type Margin } from '../charts/plot'
import { money } from './format'

interface FanChartProps {
  bands: Band[]
  initial: number
  height: number
}

const MARGIN: Margin = { top: 14, right: 16, bottom: 28, left: 56 }
const LABELS = ['95th', '75th', 'Median', '25th', '5th']

/**
 * Portfolio value over time: the 5th to 95th and 25th to 75th percentile
 * bands in Signal at two opacities, the median as a Signal line, and the
 * starting value as a dashed rule. The value axis is logarithmic, so equal
 * percentage moves are equal distances.
 */
export default function FanChart({ bands, initial, height }: FanChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const months = bands[bands.length - 1].month
  const low = Math.min(...bands.map((band) => band.values[0]), 1)
  const high = Math.max(...bands.map((band) => band.values[4]), 1)
  const pad = Math.log(high / low) * 0.06 || 0.1
  const y = linear([Math.log(low) - pad, Math.log(high) + pad], [height - MARGIN.bottom, MARGIN.top])
  const x = linear([0, months], [MARGIN.left, width - MARGIN.right])

  // Ticks at doublings of the starting value, thinned to about five.
  const doublings = []
  for (let power = Math.floor(Math.log2(low)); power <= Math.ceil(Math.log2(high)); power += 1) {
    const value = 2 ** power
    if (Math.log(value) >= Math.log(low) - pad && Math.log(value) <= Math.log(high) + pad) doublings.push(value)
  }
  const step = Math.max(1, Math.ceil(doublings.length / 5))
  const yTicks = doublings.filter((_, index) => index % step === 0)
  const years = months / 12
  const xTicks = ticks(0, years, width < 480 ? 4 : 8).filter((value) => Number.isInteger(value))

  const point = (band: Band, index: number): [number, number] => [x(band.month), y(Math.log(band.values[index]))]
  const area = (top: number, bottom: number) =>
    `${linePath(bands.map((band) => point(band, top)))}L${[...bands]
      .reverse()
      .map((band) => point(band, bottom).map((value) => value.toFixed(1)).join(' '))
      .join('L')}Z`

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const month = Math.round(x.invert(event.clientX - box.left))
    setHover(month >= 0 && month <= months ? month : null)
  }
  const hovered = hover === null ? null : bands.find((band) => band.month === hover) ?? null

  return (
    <div ref={ref} className="boost-chart">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Portfolio value over ${years} years: median ${money(initial * bands[bands.length - 1].values[2])}, 5th percentile ${money(initial * bands[bands.length - 1].values[0])}, 95th percentile ${money(initial * bands[bands.length - 1].values[4])}.`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {yTicks.map((value) => (
          <g key={value}>
            <line className="boost-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(Math.log(value))} y2={y(Math.log(value))} />
            <text className="boost-tick" x={MARGIN.left - 8} y={y(Math.log(value)) + 4} textAnchor="end">
              {money(initial * value)}
            </text>
          </g>
        ))}
        {xTicks.map((value) => (
          <text key={value} className="boost-tick" x={x(value * 12)} y={height - 8} textAnchor="middle">
            {value === 0 ? 'Start' : `Yr ${value}`}
          </text>
        ))}

        <path className="mc-band-outer" d={area(4, 0)} />
        <path className="mc-band-inner" d={area(3, 1)} />
        <line className="mc-start" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} />
        <path className="boost-model" d={linePath(bands.map((band) => point(band, 2)))} />

        {hovered && (
          <g aria-hidden="true">
            <line className="boost-crosshair" x1={x(hovered.month)} x2={x(hovered.month)} y1={MARGIN.top} y2={height - MARGIN.bottom} />
            <circle className="boost-model-dot" cx={x(hovered.month)} cy={y(Math.log(hovered.values[2]))} r="4" />
          </g>
        )}
      </svg>
      {hovered && (
        <div
          className="boost-tooltip"
          aria-hidden="true"
          style={{ left: Math.min(Math.max(x(hovered.month), 80), width - 80), top: 0 }}
        >
          <span>{hovered.month === 0 ? 'Start' : `Year ${(hovered.month / 12).toFixed(hovered.month % 12 === 0 ? 0 : 1)}`}</span>
          {[4, 3, 2, 1, 0].map((index, order) => (
            <span key={index}>
              {LABELS[order]} {money(initial * hovered.values[index])}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
