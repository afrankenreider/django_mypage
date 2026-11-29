import type { CSSProperties, ReactElement } from 'react'

export type DemoKind = 'regression' | 'kmeans' | 'neural' | 'finance' | 'dag' | 'boosting' | 'montecarlo' | 'tokenizer'

interface DemoGlyphProps {
  kind: DemoKind
  className?: string
}

/** Deterministic pseudo-random sequence so glyphs render the same every time. */
const seeded = (seed: number) => {
  let value = seed
  return () => {
    value = (value * 9301 + 49297) % 233280
    return value / 233280
  }
}

function Regression() {
  const random = seeded(7)
  const points = Array.from({ length: 22 }, (_, index) => {
    const x = 14 + (index / 21) * 132
    const y = 92 - (x - 14) * 0.5 + (random() - 0.5) * 30
    return { x, y }
  })
  return (
    <>
      {points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r="2.6"
          className="pop-in"
          style={{ fill: 'var(--data-blue)', '--enter-index': index * 0.3 } as CSSProperties}
        />
      ))}
      <path
        d="M10 96 L150 26"
        pathLength={1}
        className="draw-in"
        style={{ stroke: 'var(--signal)' }}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
    </>
  )
}

function KMeans() {
  const random = seeded(3)
  const clusters = [
    { cx: 40, cy: 76, color: 'var(--data-blue)' },
    { cx: 116, cy: 84, color: 'var(--data-teal)' },
    { cx: 88, cy: 34, color: 'var(--signal)' },
  ]
  return (
    <>
      {clusters.map((cluster, clusterIndex) =>
        Array.from({ length: 11 }, (_, index) => {
          const angle = random() * Math.PI * 2
          const radius = 9 + random() * 17
          return (
            <circle
              key={`${clusterIndex}-${index}`}
              cx={cluster.cx + Math.cos(angle) * radius}
              cy={cluster.cy + Math.sin(angle) * radius * 0.8}
              r="2.6"
              className="pop-in"
              style={{ fill: cluster.color, '--enter-index': clusterIndex * 2 + index * 0.2 } as CSSProperties}
            />
          )
        }),
      )}
      {clusters.map((cluster, index) => (
        <circle
          key={`c-${index}`}
          cx={cluster.cx}
          cy={cluster.cy}
          r="6"
          fill="none"
          strokeWidth="2"
          className="pop-in"
          style={{ stroke: cluster.color, '--enter-index': 8 + index } as CSSProperties}
        />
      ))}
    </>
  )
}

function Neural() {
  const layers = [
    [30, 60, 90],
    [22, 46, 74, 98],
    [40, 80],
  ]
  const xs = [26, 80, 134]
  const edges: { x1: number; y1: number; x2: number; y2: number; key: string }[] = []
  layers.slice(0, -1).forEach((layer, layerIndex) => {
    layer.forEach((y1, i) => {
      layers[layerIndex + 1].forEach((y2, j) => {
        edges.push({ x1: xs[layerIndex], y1, x2: xs[layerIndex + 1], y2, key: `${layerIndex}-${i}-${j}` })
      })
    })
  })
  const colors = ['var(--data-blue)', 'var(--data-teal)', 'var(--signal)']
  return (
    <>
      {edges.map((edge, index) => (
        <line
          key={edge.key}
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          pathLength={1}
          className="draw-in"
          strokeWidth="1"
          style={{ stroke: 'var(--text-secondary)', strokeOpacity: 0.45, '--enter-index': index * 0.15 } as CSSProperties}
        />
      ))}
      {layers.map((layer, layerIndex) =>
        layer.map((y, index) => (
          <circle
            key={`${layerIndex}-${index}`}
            cx={xs[layerIndex]}
            cy={y}
            r="7"
            className="pop-in"
            style={{ fill: colors[layerIndex], '--enter-index': layerIndex * 2 + index * 0.3 } as CSSProperties}
          />
        )),
      )}
    </>
  )
}

function Finance() {
  const random = seeded(11)
  let price = 88
  const candles = Array.from({ length: 12 }, (_, index) => {
    const open = price
    const close = price - 4.5 + (random() - 0.5) * 22
    price = close
    const high = Math.min(open, close) - 3 - random() * 7
    const low = Math.max(open, close) + 3 + random() * 7
    return { x: 18 + index * 11.5, open, close, high, low }
  })
  return (
    <>
      {candles.map((candle, index) => {
        const up = candle.close < candle.open
        const color = up ? 'var(--data-teal)' : 'var(--signal)'
        return (
          <g key={index} className="pop-in" style={{ '--enter-index': index * 0.4 } as CSSProperties}>
            <line x1={candle.x} x2={candle.x} y1={candle.high} y2={candle.low} strokeWidth="1.25" style={{ stroke: color }} />
            <rect
              x={candle.x - 3.5}
              y={Math.min(candle.open, candle.close)}
              width="7"
              height={Math.max(2, Math.abs(candle.close - candle.open))}
              rx="1"
              style={{ fill: color }}
            />
          </g>
        )
      })}
      <path
        d={`M${candles.map((candle) => `${candle.x} ${(candle.open + candle.close) / 2 - 2}`).join(' L')}`}
        pathLength={1}
        className="draw-in"
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        style={{ stroke: 'var(--data-blue)' }}
      />
    </>
  )
}

/** A small pipeline: done tasks in mint, one running in the accent, one skipped. */
function Dag() {
  const nodes = [
    { id: 'a', x: 14, y: 26, tone: 'done' },
    { id: 'b', x: 14, y: 82, tone: 'done' },
    { id: 'c', x: 62, y: 54, tone: 'done' },
    { id: 'd', x: 110, y: 26, tone: 'running' },
    { id: 'e', x: 110, y: 82, tone: 'skipped' },
  ]
  const edges = [
    ['a', 'c'],
    ['b', 'c'],
    ['c', 'd'],
    ['c', 'e'],
  ]
  const at = (id: string) => nodes.find((node) => node.id === id) ?? nodes[0]
  const fill = { done: 'var(--data-teal)', running: 'var(--signal)', skipped: 'none' } as const
  return (
    <>
      {edges.map(([from, to], index) => {
        const a = at(from)
        const b = at(to)
        const [x1, y1, x2, y2] = [a.x + 36, a.y + 6, b.x, b.y + 6]
        return (
          <path
            key={`${from}-${to}`}
            d={`M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`}
            pathLength={1}
            className="draw-in"
            fill="none"
            strokeWidth="1.25"
            strokeDasharray={b.tone === 'skipped' ? '0.04 0.03' : undefined}
            style={{ stroke: 'var(--text-secondary)', strokeOpacity: 0.6, '--enter-index': index * 0.4 } as CSSProperties}
          />
        )
      })}
      {nodes.map((node, index) => (
        <g key={node.id} className="pop-in" style={{ '--enter-index': index * 0.5 } as CSSProperties}>
          <rect
            x={node.x}
            y={node.y}
            width="36"
            height="12"
            rx="3"
            strokeWidth="1.25"
            strokeDasharray={node.tone === 'skipped' ? '3 2' : undefined}
            style={{ fill: 'var(--surface-strong)', stroke: node.tone === 'skipped' ? 'var(--control-border)' : 'var(--text-secondary)' }}
          />
          <circle cx={node.x + 7} cy={node.y + 6} r="2.6" style={{ fill: fill[node.tone as keyof typeof fill], stroke: 'var(--control-border)', strokeWidth: node.tone === 'skipped' ? 1 : 0 }} />
          <line x1={node.x + 13} x2={node.x + 30} y1={node.y + 6} y2={node.y + 6} strokeWidth="1.5" strokeLinecap="round" style={{ stroke: 'var(--control-border)' }} />
        </g>
      ))}
    </>
  )
}

/** Points along a curve, a coarse staircase fading out, and a finer one drawn in the accent. */
function Boosting() {
  const curve = (x: number) => 60 - Math.sin((x - 14) / 22) * 30 - (x - 14) * 0.08
  const random = seeded(5)
  const points = Array.from({ length: 18 }, (_, index) => {
    const x = 16 + index * 7.6
    return { x, y: curve(x) + (random() - 0.5) * 14 }
  })
  const staircase = (count: number) => {
    const width = 132 / count
    let d = ''
    for (let step = 0; step < count; step += 1) {
      const x0 = 14 + step * width
      const level = curve(x0 + width / 2)
      d += `${step === 0 ? 'M' : 'L'}${x0.toFixed(1)} ${level.toFixed(1)}H${(x0 + width).toFixed(1)}`
    }
    return d
  }
  return (
    <>
      <path d={staircase(3)} fill="none" strokeWidth="1.25" style={{ stroke: 'var(--control-border)' }} />
      {points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r="2.6"
          className="pop-in"
          style={{ fill: 'var(--data-blue)', '--enter-index': index * 0.3 } as CSSProperties}
        />
      ))}
      <path
        d={staircase(11)}
        pathLength={1}
        className="draw-in"
        fill="none"
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ stroke: 'var(--signal)' }}
      />
    </>
  )
}

/** Random walks fanning out from one start, with the median drawn in the accent. */
function MonteCarlo() {
  const random = seeded(17)
  const walks = Array.from({ length: 9 }, () => {
    let y = 62
    const points: string[] = ['14 62']
    for (let step = 1; step <= 16; step += 1) {
      y += (random() - 0.56) * 11
      points.push(`${(14 + step * 8.4).toFixed(1)} ${y.toFixed(1)}`)
    }
    return { d: `M${points.join('L')}`, end: y }
  })
  walks.sort((a, b) => a.end - b.end)
  const median = walks[Math.floor(walks.length / 2)]
  return (
    <>
      {walks.map((walk, index) =>
        walk === median ? null : (
          <path
            key={index}
            d={walk.d}
            pathLength={1}
            className="draw-in"
            fill="none"
            strokeWidth="1.25"
            strokeLinejoin="round"
            style={{ stroke: 'var(--data-blue)', strokeOpacity: 0.55, '--enter-index': index * 0.3 } as CSSProperties}
          />
        ),
      )}
      <path
        d={median.d}
        pathLength={1}
        className="draw-in"
        fill="none"
        strokeWidth="2.25"
        strokeLinejoin="round"
        style={{ stroke: 'var(--signal)', '--enter-index': 3 } as CSSProperties}
      />
      <circle cx="14" cy="62" r="3" style={{ fill: 'var(--text-primary)' }} />
    </>
  )
}

/** A row of byte tokens above, merged into fewer, wider tokens below. */
function Tokenizer() {
  const bytes = Array.from({ length: 12 }, (_, index) => 14 + index * 11)
  // Groups of byte positions that merge into one token each.
  const groups = [[0, 1, 2], [3, 4], [5], [6, 7, 8, 9], [10, 11]]
  return (
    <>
      {bytes.map((x, index) => (
        <rect
          key={index}
          x={x}
          y="26"
          width="8"
          height="12"
          rx="2"
          className="pop-in"
          style={{ fill: 'var(--surface-strong)', stroke: 'var(--control-border)', strokeWidth: 1, '--enter-index': index * 0.2 } as CSSProperties}
        />
      ))}
      {groups.map((group, index) => {
        const left = bytes[group[0]]
        const right = bytes[group[group.length - 1]] + 8
        const merged = group.length > 1
        return (
          <g key={index}>
            {group.map((position) => (
              <path
                key={position}
                d={`M${bytes[position] + 4} 40 L${(left + right) / 2} 74`}
                pathLength={1}
                className="draw-in"
                fill="none"
                strokeWidth="1"
                style={{ stroke: 'var(--text-secondary)', strokeOpacity: 0.5, '--enter-index': 2 + index * 0.4 } as CSSProperties}
              />
            ))}
            <rect
              x={left}
              y="76"
              width={right - left}
              height="16"
              rx="3"
              className="pop-in"
              style={{
                fill: merged ? 'color-mix(in oklab, var(--signal) 22%, transparent)' : 'var(--surface-strong)',
                stroke: merged ? 'var(--signal)' : 'var(--control-border)',
                strokeWidth: 1.25,
                '--enter-index': 4 + index * 0.4,
              } as CSSProperties}
            />
          </g>
        )
      })}
    </>
  )
}

const GLYPHS: Record<DemoKind, () => ReactElement> = {
  regression: Regression,
  kmeans: KMeans,
  neural: Neural,
  finance: Finance,
  dag: Dag,
  boosting: Boosting,
  montecarlo: MonteCarlo,
  tokenizer: Tokenizer,
}

/** A small, decorative illustration of each demo. */
export default function DemoGlyph({ kind, className = '' }: DemoGlyphProps) {
  const Glyph = GLYPHS[kind]
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <Glyph />
    </svg>
  )
}
