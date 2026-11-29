import { useState, type PointerEvent } from 'react'
import type { Point } from '../../utils/gradientBoosting'
import { useElementWidth } from '../../hooks/useElementWidth'
import { formatTick, linePath, linear, stepPath, ticks, type Margin } from '../charts/plot'

export interface StepSeries {
  /** Left edge of each piece, ascending; the first is the chart's left edge. */
  edges: number[]
  values: number[]
}

interface FitChartProps {
  train: Point[]
  test: Point[]
  truth: (x: number) => number
  fit: StepSeries
  xDomain: [number, number]
  /** Where the training data ends; the chart shades the rest. */
  dataMax: number
  yDomain: [number, number]
  height: number
  label: string
}

const MARGIN: Margin = { top: 12, right: 12, bottom: 28, left: 40 }

/** Index of the piece containing x. */
const pieceAt = (edges: number[], x: number) => {
  let index = 0
  while (index + 1 < edges.length && edges[index + 1] <= x) index += 1
  return index
}

/**
 * The data and the ensemble's prediction. Training points are filled Sky,
 * test points hollow, the true function a dashed neutral line, and the
 * model a Signal step line. Hovering shows the values under the pointer.
 */
export default function FitChart({ train, test, truth, fit, xDomain, dataMax, yDomain, height, label }: FitChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hoverX, setHoverX] = useState<number | null>(null)

  const x = linear(xDomain, [MARGIN.left, width - MARGIN.right])
  const y = linear(yDomain, [height - MARGIN.bottom, MARGIN.top])
  const xTicks = ticks(xDomain[0], xDomain[1], width < 480 ? 6 : 12)
  const yTicks = ticks(yDomain[0], yDomain[1], 5)

  const truthLine = linePath(
    Array.from({ length: 121 }, (_, index) => {
      const value = xDomain[0] + ((xDomain[1] - xDomain[0]) * index) / 120
      return [x(value), y(truth(value))] as [number, number]
    }),
  )
  const fitLine = stepPath([
    ...fit.edges.map((edge, index) => [x(edge), y(fit.values[index])] as [number, number]),
    [x(xDomain[1]), y(fit.values[fit.values.length - 1])],
  ])

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const value = x.invert(event.clientX - box.left)
    setHoverX(value >= xDomain[0] && value <= xDomain[1] ? value : null)
  }

  const hover =
    hoverX === null
      ? null
      : { x: hoverX, model: fit.values[pieceAt(fit.edges, hoverX)], truth: truth(hoverX), left: x(hoverX) }

  return (
    <div ref={ref} className="boost-chart">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={label}
        onPointerMove={onMove}
        onPointerLeave={() => setHoverX(null)}
      >
        <rect
          className="boost-beyond"
          x={x(dataMax)}
          y={MARGIN.top}
          width={x(xDomain[1]) - x(dataMax)}
          height={height - MARGIN.top - MARGIN.bottom}
        />
        {x(xDomain[1]) - x(dataMax) >= 110 && (
          <text className="boost-tick" x={x(dataMax) + 6} y={MARGIN.top + 12}>
            No training data
          </text>
        )}

        {yTicks.map((value) => (
          <g key={value}>
            <line className="boost-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} />
            <text className="boost-tick" x={MARGIN.left - 8} y={y(value) + 4} textAnchor="end">
              {formatTick(value)}
            </text>
          </g>
        ))}
        {xTicks.map((value) => (
          <text key={value} className="boost-tick" x={x(value)} y={height - 8} textAnchor="middle">
            {formatTick(value)}
          </text>
        ))}

        <path className="boost-truth" d={truthLine} />
        {test.map((point, index) => (
          <circle key={`t${index}`} className="boost-test" cx={x(point.x)} cy={y(point.y)} r="3.5" />
        ))}
        {train.map((point, index) => (
          <circle key={`r${index}`} className="boost-train" cx={x(point.x)} cy={y(point.y)} r="4" />
        ))}
        <path className="boost-model" d={fitLine} />

        {hover && (
          <g aria-hidden="true">
            <line className="boost-crosshair" x1={hover.left} x2={hover.left} y1={MARGIN.top} y2={height - MARGIN.bottom} />
            <circle className="boost-model-dot" cx={hover.left} cy={y(hover.model)} r="4" />
          </g>
        )}
      </svg>
      {hover && (
        <div
          className="boost-tooltip"
          aria-hidden="true"
          style={{ left: Math.min(Math.max(hover.left, 70), width - 70), top: 0 }}
        >
          <span>x = {hover.x.toFixed(2)}</span>
          <span>Model {hover.model.toFixed(3)}</span>
          <span>True {hover.truth.toFixed(3)}</span>
        </div>
      )}
    </div>
  )
}
