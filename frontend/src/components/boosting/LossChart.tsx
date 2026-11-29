import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth'
import { formatTick, linePath, linear, ticks, type Margin } from '../charts/plot'

interface LossChartProps {
  train: number[]
  test: number[]
  /** Trees in the ensemble now. */
  current: number
  /** Trees at the lowest test error. */
  best: number
  onPick: (trees: number) => void
  height: number
}

const MARGIN: Margin = { top: 14, right: 48, bottom: 28, left: 44 }

/**
 * Training and test error against the number of trees. Train is Sky, test
 * is ink, both labeled at their line ends. A Signal marker shows where the
 * test error bottoms out. Clicking or dragging picks the number of trees.
 */
export default function LossChart({ train, test, current, best, onPick, height }: LossChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const last = train.length - 1

  const x = linear([0, last], [MARGIN.left, width - MARGIN.right])
  const top = Math.max(...train, ...test)
  const y = linear([0, top * 1.05], [height - MARGIN.bottom, MARGIN.top])
  const xTicks = ticks(0, last, width < 420 ? 4 : 8)
  const yTicks = ticks(0, top * 1.05, 4)

  const toPath = (values: number[]) => linePath(values.map((value, index) => [x(index), y(value)]))
  const treesAt = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return Math.round(Math.max(0, Math.min(last, x.invert(event.clientX - box.left))))
  }

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }
    if (event.key in moves) {
      event.preventDefault()
      onPick(Math.max(0, Math.min(last, current + moves[event.key])))
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      onPick(event.key === 'Home' ? 0 : last)
    }
  }

  const shown = hover ?? current

  // End labels at least 13px apart, centered on the two line ends and kept inside the plot.
  const [trainEnd, testEnd] = [y(train[last]), y(test[last])]
  const gap = 13
  let [trainLabel, testLabel] = [trainEnd, testEnd]
  if (Math.abs(trainEnd - testEnd) < gap) {
    const middle = (trainEnd + testEnd) / 2
    const trainBelow = trainEnd >= testEnd
    trainLabel = middle + (trainBelow ? gap / 2 : -gap / 2)
    testLabel = middle + (trainBelow ? -gap / 2 : gap / 2)
  }
  const floor = height - MARGIN.bottom - 2
  const shift = Math.max(0, Math.max(trainLabel, testLabel) - floor)
  trainLabel -= shift
  testLabel -= shift

  return (
    <div ref={ref} className="boost-chart">
      <svg
        width={width}
        height={height}
        className="boost-scrub"
        role="slider"
        tabIndex={0}
        aria-label="Number of trees, on the error chart"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={current}
        aria-valuetext={`${current} trees: training error ${train[current].toFixed(3)}, test error ${test[current].toFixed(3)}`}
        onKeyDown={onKey}
        onPointerMove={(event) => {
          const trees = treesAt(event)
          setHover(trees)
          if (event.buttons === 1) onPick(trees)
        }}
        onPointerDown={(event) => onPick(treesAt(event))}
        onPointerLeave={() => setHover(null)}
      >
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
            {value}
          </text>
        ))}

        <line className="boost-best" x1={x(best)} x2={x(best)} y1={MARGIN.top} y2={height - MARGIN.bottom} />
        <path className="boost-loss-train" d={toPath(train)} />
        <path className="boost-loss-test" d={toPath(test)} />
        <text className="boost-end-label" x={x(last) + 6} y={trainLabel + 4}>
          Train
        </text>
        <text className="boost-end-label" x={x(last) + 6} y={testLabel + 4}>
          Test
        </text>

        <line className="boost-current" x1={x(current)} x2={x(current)} y1={MARGIN.top} y2={height - MARGIN.bottom} />
        <circle className="boost-loss-train-dot" cx={x(shown)} cy={y(train[shown])} r="4" />
        <circle className="boost-loss-test-dot" cx={x(shown)} cy={y(test[shown])} r="4" />
        {hover !== null && (
          <line className="boost-crosshair" x1={x(hover)} x2={x(hover)} y1={MARGIN.top} y2={height - MARGIN.bottom} />
        )}
      </svg>
      {hover !== null && (
        <div
          className="boost-tooltip"
          aria-hidden="true"
          style={{ left: Math.min(Math.max(x(hover), 70), width - 70), top: 0 }}
        >
          <span>{hover} trees</span>
          <span>Train {train[hover].toFixed(3)}</span>
          <span>Test {test[hover].toFixed(3)}</span>
        </div>
      )}
    </div>
  )
}
