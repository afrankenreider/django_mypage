import { useMemo, useState } from 'react'
import { useElementWidth } from '../../hooks/useElementWidth'
import { linear, type Margin } from '../charts/plot'
import { money } from './format'

interface EndingHistogramProps {
  /** Final wealth multiples, sorted ascending. */
  sorted: Float64Array
  /** The 5th percentile multiple: bars below it are the tail behind CVaR. */
  p5: number
  initial: number
  height: number
}

const MARGIN: Margin = { top: 14, right: 16, bottom: 28, left: 16 }
const BAR_COUNT = 56

/**
 * Where portfolios ended: a histogram of final values on a log scale,
 * between the 0.5th and 99.5th percentiles. Bars in the worst 5% are
 * Signal, the rest neutral; dashed rules mark the start and the 5th
 * percentile. Hovering a bar shows its range and share of paths.
 */
export default function EndingHistogram({ sorted, p5, initial, height }: EndingHistogramProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const { bars, lo, hi, tallest } = useMemo(() => {
    const n = sorted.length
    const lo = Math.log(Math.min(sorted[Math.floor(n * 0.005)], 0.98))
    const hi = Math.log(Math.max(sorted[Math.min(n - 1, Math.floor(n * 0.995))], 1.02))
    const counts = new Array<number>(BAR_COUNT).fill(0)
    const width = (hi - lo) / BAR_COUNT
    for (let i = 0; i < n; i += 1) {
      const bin = Math.floor((Math.log(sorted[i]) - lo) / width)
      if (bin >= 0 && bin < BAR_COUNT) counts[bin] += 1
    }
    const bars = counts.map((value, index) => ({
      from: Math.exp(lo + index * width),
      to: Math.exp(lo + (index + 1) * width),
      share: value / n,
    }))
    return { bars, lo, hi, tallest: Math.max(...bars.map((bar) => bar.share)) }
  }, [sorted])

  const x = linear([lo, hi], [MARGIN.left, width - MARGIN.right])
  const y = linear([0, tallest * 1.3], [height - MARGIN.bottom, MARGIN.top])
  const barWidth = (width - MARGIN.left - MARGIN.right) / BAR_COUNT
  const marks = [
    { value: 1, label: 'Start', className: 'mc-start' },
    { value: p5, label: '5th percentile', className: 'mc-p5' },
  ]
  const hovered = hover === null ? null : bars[hover]

  return (
    <div ref={ref} className="boost-chart">
      <svg width={width} height={height} role="img" aria-label="Histogram of final portfolio values, with the worst five percent highlighted." onPointerLeave={() => setHover(null)}>
        <line className="boost-zero" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(0)} y2={y(0)} />
        {bars.map((bar, index) => {
          const barHeight = y(0) - y(bar.share)
          return (
            <rect
              key={index}
              className={bar.to <= p5 ? 'mc-bar mc-bar-tail' : 'mc-bar'}
              x={x(Math.log(bar.from)) + 1}
              y={y(bar.share)}
              width={Math.max(1, barWidth - 2)}
              height={Math.max(0, barHeight)}
              rx="1.5"
              data-on={hover === index ? '' : undefined}
              onPointerEnter={() => setHover(index)}
            />
          )
        })}
        {marks.map((mark, index) => {
          const at = x(Math.log(mark.value))
          // Labels point away from each other, flip inward near an edge, and
          // the second drops a line when the two would touch.
          const room = 92
          const wantsLeft = mark.value !== 1
          const left = wantsLeft ? at - room > MARGIN.left : at + room > width - MARGIN.right
          const crowded = index === 1 && Math.abs(at - x(Math.log(marks[0].value))) < room
          return (
            <g key={mark.label}>
              <line className={mark.className} x1={at} x2={at} y1={MARGIN.top} y2={height - MARGIN.bottom} />
              <text
                className="boost-tick"
                x={at + (left ? -6 : 6)}
                y={MARGIN.top + 10 + (crowded ? 13 : 0)}
                textAnchor={left ? 'end' : 'start'}
              >
                {mark.label}
              </text>
            </g>
          )
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const value = Math.exp(lo + (hi - lo) * t)
          return (
            <text key={t} className="boost-tick" x={x(Math.log(value))} y={height - 8} textAnchor={t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}>
              {money(initial * value)}
            </text>
          )
        })}
      </svg>
      {hovered && (
        <div
          className="boost-tooltip"
          aria-hidden="true"
          style={{ left: Math.min(Math.max(x(Math.log(hovered.from)) + barWidth / 2, 80), width - 80), top: 0 }}
        >
          <span>
            {money(initial * hovered.from)} to {money(initial * hovered.to)}
          </span>
          <span>{(hovered.share * 100).toFixed(2)}% of paths</span>
        </div>
      )}
    </div>
  )
}
