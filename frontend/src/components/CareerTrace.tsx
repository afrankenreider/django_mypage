import { useState, type CSSProperties } from 'react'
import {
  COMPANY_COLOR,
  formatSpan,
  monthsNow,
  roleEnd,
  rolePeriod,
  roles,
  toMonths,
  type Company,
} from '../data/career'

interface CareerTraceProps {
  /** Show the selected role's summary under the selector. */
  showDetail?: boolean
  className?: string
}

const WIDTH = 1000
const HEIGHT = 200
const levelY = (level: number) => 176 - level * 38
const COMPANIES = Object.keys(COMPANY_COLOR) as Company[]

/**
 * The career as a stepped trace: time runs left to right, and each step up
 * is a change in scope. Color marks the company. The chart is pointer
 * decoration; the role buttons under it carry the same facts and the
 * selection for keyboard and screen reader users.
 */
export default function CareerTrace({ showDetail = false, className = '' }: CareerTraceProps) {
  const [selected, setSelected] = useState(roles.length - 1)
  const [hovered, setHovered] = useState<number | null>(null)
  const active = hovered ?? selected

  const first = toMonths(roles[0].start)
  const now = monthsNow()
  const span = now - first
  const x = (months: number) => ((months - first) / span) * WIDTH
  const pct = (months: number) => `${((months - first) / span) * 100}%`

  const steps = roles.map((role, index) => {
    const start = toMonths(role.start)
    const end = roleEnd(index) ?? now
    return { role, index, start, end, x0: x(start), x1: x(end), y: levelY(role.level) }
  })

  const outline = steps
    .map((step, index) => `${index === 0 ? `M${step.x0} ${step.y}` : `V${step.y}`}H${step.x1}`)
    .join('')
  const area = `${outline}V${HEIGHT}H0Z`

  const firstYear = Math.ceil(first / 12)
  const years = Array.from({ length: Math.floor(now / 12) - firstYear + 1 }, (_, i) => firstYear + i)
  const activeStep = steps[active]
  const flip = activeStep.x0 > WIDTH * 0.6

  return (
    <div className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="display-heading display-section max-w-[18ch]">
          {Math.floor(span / 12)} years, two companies, six roles
        </h2>
        <ul className="flex gap-5 text-sm text-body">
          {COMPANIES.map((company) => (
            <li key={company} className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-0.5 w-4"
                style={{ background: COMPANY_COLOR[company] }}
              />
              {company}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-10 sm:mt-14" aria-hidden="true">
        <div className="relative">
          <span
            className="annot absolute z-10 -translate-y-full whitespace-nowrap pb-3 transition-[left] duration-300 ease-out motion-reduce:transition-none"
            style={{
              left: flip ? undefined : pct(activeStep.start),
              right: flip ? `${100 - (activeStep.x1 / WIDTH) * 100}%` : undefined,
              top: `${(activeStep.y / HEIGHT) * 100}%`,
            }}
          >
            <span className="text-ink">{activeStep.role.title}</span>
            <span className="mx-1.5">/</span>
            {formatSpan(activeStep.end - activeStep.start)}
          </span>

          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="trace h-[clamp(9rem,20vw,14rem)]"
            data-active=""
            onPointerLeave={() => setHovered(null)}
          >
            {[0, 1, 2, 3, 4].map((level) => (
              <line key={level} className="trace-grid" x1="0" x2={WIDTH} y1={levelY(level)} y2={levelY(level)} strokeDasharray="2 6" />
            ))}
            <g className="trace-wipe">
              <path d={area} className="trace-area" style={{ fill: 'var(--text-primary)' }} />
              {steps.map(({ role, index, x0, x1, y }) => {
                const color = COMPANY_COLOR[role.company]
                const riser = index === 0 ? '' : `M${x0} ${steps[index - 1].y}V${y}`
                return (
                  <g
                    key={index}
                    className="trace-step"
                    data-on={index === active ? '' : undefined}
                    onPointerEnter={() => setHovered(index)}
                    onClick={() => setSelected(index)}
                  >
                    <rect className="band" x={x0} y={y} width={x1 - x0} height={HEIGHT - y} style={{ fill: color }} />
                    <path
                      d={`${riser}M${x0} ${y}H${x1}`}
                      className="seg"
                      style={{ stroke: color, fill: 'none' }}
                    />
                    <rect className="hit" x={x0} y="0" width={Math.max(x1 - x0, 12)} height={HEIGHT} />
                  </g>
                )
              })}
            </g>
          </svg>

          {/* Nodes and the end tick are HTML so they stay round when the chart stretches. */}
          {steps.map(({ role, index, start, y }) => (
            <span
              key={index}
              className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-page transition-transform duration-200 motion-reduce:transition-none"
              style={{
                left: pct(start),
                top: `${(y / HEIGHT) * 100}%`,
                borderColor: COMPANY_COLOR[role.company],
                scale: index === active ? '1.4' : '1',
              }}
            />
          ))}
          <span
            className="pointer-events-none absolute right-0 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/2 rounded-full"
            style={{ top: `${(steps[steps.length - 1].y / HEIGHT) * 100}%`, background: 'var(--signal)' }}
          />
        </div>

        <div className="relative mt-3 h-4 border-t hairline">
          {years.map((year) => (
            <span
              key={year}
              className={`annot absolute top-2 -translate-x-1/2 ${year % 2 === 1 ? 'max-sm:hidden' : ''}`}
              style={{ left: pct(year * 12) }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      <ul className={`role-grid frame-bleed mt-12 border-t hairline ${showDetail ? 'border-b' : ''}`}>
        {roles.map((role, index) => (
          <li key={`${role.title}-${role.start}`}>
            <button
              type="button"
              className="role-cell"
              aria-pressed={index === selected}
              style={{ '--co': COMPANY_COLOR[role.company] } as CSSProperties}
              onClick={() => setSelected(index)}
              onPointerEnter={() => setHovered(index)}
              onPointerLeave={() => setHovered(null)}
            >
              <span className="annot">{rolePeriod(index)}</span>
              <span className="font-medium leading-snug text-ink">{role.title}</span>
              <span className="mt-auto inline-flex items-center gap-2 pt-2 text-[0.8125rem]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: COMPANY_COLOR[role.company] }} />
                {role.company}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {showDetail && (
        <div className="grid gap-x-12 gap-y-3 pt-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]" aria-live="polite">
          <p className="display-heading text-2xl">
            {roles[selected].title}
            <span className="annot mt-2 block">
              {roles[selected].company} / {rolePeriod(selected)}
            </span>
          </p>
          <p className="body-copy max-w-[62ch] text-lg">{roles[selected].summary}</p>
        </div>
      )}
    </div>
  )
}
