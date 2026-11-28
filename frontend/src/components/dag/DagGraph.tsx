import { useMemo, type CSSProperties, type KeyboardEvent } from 'react'
import type { Run, RunOptions, Scheduler } from '../../utils/dagScheduler'
import { faultName, stateColor, stateLine, stateName } from './states'

interface Box {
  x: number
  y: number
}

interface Geometry {
  w: number
  h: number
  boxes: Map<string, Box>
  width: number
  height: number
}

const PAD = 18

/**
 * Lay tasks out by depth: columns left to right on wide screens, rows top
 * to bottom on narrow ones. Tasks at the same depth stack around the
 * middle, in pipeline order.
 */
function layout(scheduler: Scheduler, vertical: boolean): Geometry {
  const w = vertical ? 112 : 136
  const h = vertical ? 50 : 56
  const along = vertical ? 32 : 36
  const across = vertical ? 10 : 16

  const layers = new Map<number, string[]>()
  for (const spec of scheduler.specs) {
    const depth = scheduler.depth.get(spec.id) ?? 0
    layers.set(depth, [...(layers.get(depth) ?? []), spec.id])
  }
  const widest = Math.max(...[...layers.values()].map((ids) => ids.length))
  const span = widest * (vertical ? w : h) + (widest - 1) * across

  const boxes = new Map<string, Box>()
  for (const [depth, ids] of layers) {
    const size = ids.length * (vertical ? w : h) + (ids.length - 1) * across
    ids.forEach((id, index) => {
      const offset = (span - size) / 2 + index * ((vertical ? w : h) + across)
      const main = depth * ((vertical ? h : w) + along)
      boxes.set(id, vertical ? { x: offset, y: main } : { x: main, y: offset })
    })
  }

  const count = layers.size
  const length = count * (vertical ? h : w) + (count - 1) * along
  return { w, h, boxes, width: vertical ? span : length, height: vertical ? length : span }
}

interface DagGraphProps {
  scheduler: Scheduler
  run: Run
  options: RunOptions
  selected: string
  onSelect: (id: string) => void
  vertical: boolean
}

/**
 * The pipeline as a graph. Each task shows its state as a colored dot and a
 * status line; edges from a finished parent turn solid, edges into a
 * skipped or upstream-failed task turn dashed. Tasks are buttons that pick
 * the task for the inspector.
 */
export default function DagGraph({ scheduler, run, options, selected, onSelect, vertical }: DagGraphProps) {
  const geometry = useMemo(() => layout(scheduler, vertical), [scheduler, vertical])
  const { w, h, boxes, width, height } = geometry

  const edges = scheduler.specs.flatMap((spec) =>
    spec.upstream.map((parent) => {
      const from = boxes.get(parent) as Box
      const to = boxes.get(spec.id) as Box
      let d: string
      if (vertical) {
        const [x1, y1, x2, y2] = [from.x + w / 2, from.y + h, to.x + w / 2, to.y]
        const bend = (y2 - y1) / 2
        d = `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}`
      } else {
        const [x1, y1, x2, y2] = [from.x + w, from.y + h / 2, to.x, to.y + h / 2]
        const bend = (x2 - x1) / 2
        d = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`
      }
      const source = run.tasks[parent].state
      const target = run.tasks[spec.id].state
      const tone =
        target === 'skipped' || target === 'upstream_failed'
          ? 'off'
          : source === 'success'
            ? 'done'
            : source === 'failed'
              ? 'failed'
              : 'idle'
      return { key: `${parent}-${spec.id}`, d, tone, end: vertical ? [to.x + w / 2, to.y] : [to.x, to.y + h / 2] }
    }),
  )

  const onKey = (event: KeyboardEvent, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(id)
    }
  }

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${height + PAD * 2}`}
      className="dag-graph"
      role="group"
      aria-label="Pipeline graph. Select a task to inspect it."
    >
      {edges.map((edge) => (
        <g key={edge.key} className="dag-edge" data-tone={edge.tone}>
          <path d={edge.d} />
          <circle cx={edge.end[0]} cy={edge.end[1]} r="2.2" />
        </g>
      ))}

      {scheduler.specs.map((spec) => {
        const box = boxes.get(spec.id) as Box
        const task = run.tasks[spec.id]
        const fault = options.faults[spec.id] ?? 'healthy'
        const isSelected = selected === spec.id
        const progress = task.state === 'running' ? (spec.duration - task.remaining) / spec.duration : 0
        return (
          <g
            key={spec.id}
            className="dag-node"
            data-state={task.state}
            data-selected={isSelected ? '' : undefined}
            transform={`translate(${box.x} ${box.y})`}
            role="button"
            tabIndex={0}
            aria-pressed={isSelected}
            aria-label={`${spec.id}: ${stateName[task.state]}${fault === 'healthy' ? '' : `, set to ${faultName[fault].toLowerCase()}`}`}
            onClick={() => onSelect(spec.id)}
            onKeyDown={(event) => onKey(event, spec.id)}
            style={{ '--state-color': stateColor[task.state] } as CSSProperties}
          >
            <rect className="dag-node-focus" x="-4" y="-4" width={w + 8} height={h + 8} rx="9" />
            <rect className="dag-node-box" width={w} height={h} rx="6" />
            {/* A branch task gets a diamond in place of the dot. */}
            {spec.branch ? (
              <rect
                className="dag-node-dot"
                x="8.5"
                y={h / 2 - 11.5}
                width="7"
                height="7"
                transform={`rotate(45 12 ${h / 2 - 8})`}
              />
            ) : (
              <circle className="dag-node-dot" cx="12" cy={h / 2 - 8} r="4" />
            )}
            <text className="dag-node-name" x="22" y={h / 2 - 4}>
              {spec.id}
            </text>
            <text className="dag-node-state" x="12" y={h / 2 + 13}>
              {stateLine(spec, task, run.tick)}
            </text>
            {task.state === 'running' && (
              <rect
                className="dag-node-progress"
                x="6"
                y={h - 5}
                width={w - 12}
                height="2"
                style={{ transform: `scaleX(${progress})` }}
              />
            )}
            {fault !== 'healthy' && (
              <text className="dag-node-fault" data-fault={fault} x={w} y="-5" textAnchor="end">
                {faultName[fault].toLowerCase()}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
