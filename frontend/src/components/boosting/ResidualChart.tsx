import { useElementWidth } from '../../hooks/useElementWidth'
import type { StepSeries } from './FitChart'
import { formatTick, linear, stepPath, ticks, type Margin } from '../charts/plot'

interface ResidualChartProps {
  xs: number[]
  residuals: number[]
  tree: StepSeries
  xDomain: [number, number]
  /** Symmetric around zero, so a positive and a negative residual of the same size look the same. */
  limit: number
  height: number
  label: string
}

const MARGIN: Margin = { top: 12, right: 12, bottom: 28, left: 40 }

/**
 * What one tree sees: the residuals left by the trees before it (Sky
 * dots) and the step function the tree fits to them (Signal). The zero
 * line is where a perfect model would leave every point.
 */
export default function ResidualChart({ xs, residuals, tree, xDomain, limit, height, label }: ResidualChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const x = linear(xDomain, [MARGIN.left, width - MARGIN.right])
  const y = linear([-limit, limit], [height - MARGIN.bottom, MARGIN.top])
  const yTicks = ticks(-limit, limit, 4)
  const xTicks = ticks(xDomain[0], xDomain[1], width < 420 ? 4 : 6)

  const treeLine = stepPath([
    ...tree.edges.map((edge, index) => [x(edge), y(tree.values[index])] as [number, number]),
    [x(xDomain[1]), y(tree.values[tree.values.length - 1])],
  ])

  return (
    <div ref={ref} className="boost-chart">
      <svg width={width} height={height} role="img" aria-label={label}>
        {yTicks.map((value) => (
          <g key={value}>
            <line
              className={value === 0 ? 'boost-zero' : 'boost-grid'}
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(value)}
              y2={y(value)}
            />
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
        {residuals.map((value, index) => (
          <circle
            key={index}
            className="boost-train"
            cx={x(xs[index])}
            cy={y(Math.max(-limit, Math.min(limit, value)))}
            r="4"
          />
        ))}
        <path className="boost-model" d={treeLine} />
      </svg>
    </div>
  )
}
