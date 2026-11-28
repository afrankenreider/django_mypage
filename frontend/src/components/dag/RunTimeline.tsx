import type { CSSProperties } from 'react'
import type { Run, Scheduler } from '../../utils/dagScheduler'

interface RunTimelineProps {
  scheduler: Scheduler
  run: Run
  /** Minutes the axis covers. */
  horizon: number
}

const pct = (value: number, horizon: number) => `${(value / horizon) * 100}%`

/**
 * The run as a Gantt chart: one row per task, a bar per attempt (mint when
 * it succeeded, red when it failed, accent while running), a dashed outline
 * for time spent queued, and a dotted line for the wait before a retry.
 */
export default function RunTimeline({ scheduler, run, horizon }: RunTimelineProps) {
  const marks = Array.from({ length: Math.floor(horizon / 5) + 1 }, (_, index) => index * 5)

  return (
    <div className="gantt" style={{ '--horizon': horizon } as CSSProperties}>
      <div className="gantt-row" aria-hidden="true">
        <span />
        <span className="gantt-axis">
          {marks.map((mark) => (
            <span key={mark} className="annot" style={{ left: pct(mark, horizon) }}>
              {mark}
            </span>
          ))}
        </span>
      </div>
      <ul>
        {scheduler.specs.map((spec) => {
          const segments = run.segments.filter((segment) => segment.task === spec.id)
          const attempts = segments.filter((segment) => segment.kind === 'running').length
          return (
            <li key={spec.id} className="gantt-row">
              <span className="annot truncate text-ink">{spec.id}</span>
              <span className="gantt-track">
                <span className="visually-hidden">
                  {attempts === 0 ? 'No attempts yet' : `${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`}
                </span>
                {segments.map((segment, index) => {
                  const end = segment.end ?? run.tick
                  return (
                    <span
                      key={index}
                      aria-hidden="true"
                      className="gantt-seg"
                      data-kind={segment.kind}
                      data-outcome={segment.outcome ?? (segment.end === null ? 'open' : undefined)}
                      style={{ left: pct(segment.start, horizon), width: pct(end - segment.start, horizon) }}
                    />
                  )
                })}
                <span aria-hidden="true" className="gantt-now" style={{ left: pct(run.tick, horizon) }} />
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
