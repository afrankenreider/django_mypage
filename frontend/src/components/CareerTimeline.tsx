import type { CSSProperties } from 'react'
import {
  COMPANY_COLOR,
  formatSpan,
  monthsNow,
  roleEnd,
  rolePeriod,
  roles,
  toMonths,
} from '../data/career'
import { enterIndex } from '../utils/motion'

interface CareerTimelineProps {
  /** Show each role's summary under its title. */
  detailed?: boolean
}

/**
 * Every role as a row on one shared year scale, newest first. Bars are
 * positioned by start and end month, so gaps, overlaps, and the length of
 * each role read straight off the grid. The bars are decoration; each row
 * states its period and length in text.
 */
export default function CareerTimeline({ detailed = false }: CareerTimelineProps) {
  const now = monthsNow()
  const firstYear = Math.floor(toMonths(roles[0].start) / 12)
  const lastYear = Math.floor((now - 1) / 12) + 1
  const origin = firstYear * 12
  const span = (lastYear - firstYear) * 12
  const pct = (months: number) => (((months - origin) / span) * 100).toFixed(3) + '%'
  const years = Array.from({ length: lastYear - firstYear }, (_, i) => firstYear + i)

  const rows = roles
    .map((role, index) => {
      const start = toMonths(role.start)
      const end = roleEnd(index) ?? now
      return { role, index, start, end, current: roleEnd(index) === null }
    })
    .reverse()

  return (
    <div
      className="career on-scroll"
      style={{ '--years': years.length, '--now': pct(now) } as CSSProperties}
    >
      <div className="career-head" aria-hidden="true">
        <div className="career-scale">
          {years.map((year) => (
            <span key={year} style={{ left: pct(year * 12) }}>
              {year}
            </span>
          ))}
        </div>
      </div>

      <ol>
        {rows.map(({ role, index, start, end, current }, order) => {
          const color = COMPANY_COLOR[role.company]
          const length = formatSpan(end - start)
          // Late bars put their length on the left so it stays on the grid.
          const flip = (end - origin) / span > 0.8
          return (
            <li key={role.start} className="career-row" style={{ '--co': color } as CSSProperties}>
              <p className="career-period annot">{rolePeriod(index)}</p>
              <div className="career-role">
                <h3 className="font-medium text-ink">{role.title}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                  <span aria-hidden="true" className="inline-block h-1.5 w-1.5" style={{ background: color }} />
                  {role.company}
                  <span className="visually-hidden">, {length}</span>
                </p>
                {detailed && <p className="body-copy mt-3 max-w-[58ch] text-[0.9375rem]">{role.summary}</p>}
              </div>
              <div className="career-track" aria-hidden="true">
                <span
                  className="career-bar grow-x"
                  data-current={current ? '' : undefined}
                  style={{ left: pct(start), width: `calc(${pct(end)} - ${pct(start)})`, ...enterIndex(rows.length - 1 - order) }}
                />
                <span
                  className="career-length annot"
                  style={flip ? { right: `calc(100% - ${pct(start)})` } : { left: pct(end) }}
                >
                  {length}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
