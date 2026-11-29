import { useState, type PointerEvent } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth'
import { linePath, linear, ticks, type Margin } from '../charts/plot'

interface TokenCurveProps {
  /** Merge counts the curve was measured at, ascending, starting at 0. */
  points: number[]
  /** Tokens for the sample text at each point. */
  counts: number[]
  /** Merges in use now. */
  current: number
  onPick: (merges: number) => void
  height: number
}

const MARGIN: Margin = { top: 14, right: 16, bottom: 28, left: 44 }

/**
 * Tokens needed for the sample text as the vocabulary grows: one Signal
 * line, with a rule at the merges in use. Clicking or dragging picks a
 * vocabulary size.
 */
export default function TokenCurve({ points, counts, current, onPick, height }: TokenCurveProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const last = points[points.length - 1] || 1
  const top = Math.max(...counts, 1)

  const x = linear([0, last], [MARGIN.left, width - MARGIN.right])
  const y = linear([0, top * 1.08], [height - MARGIN.bottom, MARGIN.top])
  const xTicks = ticks(0, last, width < 420 ? 4 : 7)
  const yTicks = ticks(0, top * 1.08, 4)

  const at = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.round(Math.max(0, Math.min(last, x.invert(event.clientX - box.left))))
  }
  // Nearest measured point, for the readout.
  const nearest = (merges: number) =>
    points.reduce((best, point, index) => (Math.abs(point - merges) < Math.abs(points[best] - merges) ? index : best), 0)
  const shown = hover === null ? null : nearest(hover)

  return (
    <div ref={ref} className="boost-chart">
      <svg
        width={width}
        height={height}
        className="boost-scrub"
        role="img"
        aria-label={`Tokens for the sample text fall from ${counts[0]} with no merges to ${counts[counts.length - 1]} with ${last}.`}
        onPointerMove={(event) => {
          const merges = at(event)
          setHover(merges)
          if (event.buttons === 1) onPick(merges)
        }}
        onPointerDown={(event) => onPick(at(event))}
        onPointerLeave={() => setHover(null)}
      >
        {yTicks.map((value) => (
          <g key={value}>
            <line className="boost-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} />
            <text className="boost-tick" x={MARGIN.left - 8} y={y(value) + 4} textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        {xTicks.map((value) => (
          <text key={value} className="boost-tick" x={x(value)} y={height - 8} textAnchor="middle">
            {value}
          </text>
        ))}
        <path className="boost-model" d={linePath(points.map((point, index) => [x(point), y(counts[index])]))} />
        <line className="boost-current" x1={x(current)} x2={x(current)} y1={MARGIN.top} y2={height - MARGIN.bottom} />
        {shown !== null && (
          <g aria-hidden="true">
            <line className="boost-crosshair" x1={x(points[shown])} x2={x(points[shown])} y1={MARGIN.top} y2={height - MARGIN.bottom} />
            <circle className="boost-model-dot" cx={x(points[shown])} cy={y(counts[shown])} r="4" />
          </g>
        )}
      </svg>
      {shown !== null && (
        <div className="boost-tooltip" aria-hidden="true" style={{ left: Math.min(Math.max(x(points[shown]), 70), width - 70), top: 0 }}>
          <span>{points[shown]} merges</span>
          <span>{counts[shown]} tokens</span>
        </div>
      )}
    </div>
  )
}
