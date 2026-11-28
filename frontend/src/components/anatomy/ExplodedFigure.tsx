import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { boundsOf, facesOf, paintOrder, project, type Assembly, type Part } from './iso'
import { useMediaQuery } from '../../hooks/useMediaQuery'

/** Extra drawing width to the right of the figure for the callout labels. */
const CALLOUT_ROOM = 108
const LEADER_RISE = 12

export function Solid({ part }: { part: Part }) {
  const faces = facesOf(part)
  return (
    <g className={`fig-${part.tone}`}>
      <path className="fig-face fig-left" d={faces.left} />
      <path className="fig-face fig-right" d={faces.right} />
      <path className="fig-face fig-top" d={faces.top} />
      {part.marks.map((mark, index) => (
        <path key={index} className={`fig-${mark.kind}`} d={mark.d} />
      ))}
    </g>
  )
}

/** Where each assembly's leader starts: the right corner of its largest part. */
function anchorOf(assembly: Assembly): [number, number] {
  const largest = assembly.parts.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a))
  return project(largest.x + largest.w, largest.y, largest.z + largest.h)
}

/** The floor shadow: the footprint of every part, a little larger. */
function shadowOf(assemblies: Assembly[]): string {
  const parts = assemblies.flatMap((assembly) => assembly.parts)
  const minX = Math.min(...parts.map((part) => part.x)) - 4
  const minY = Math.min(...parts.map((part) => part.y)) - 4
  const maxX = Math.max(...parts.map((part) => part.x + part.w)) + 6
  const maxY = Math.max(...parts.map((part) => part.y + part.d)) + 6
  return [project(minX, minY, 0), project(maxX, minY, 0), project(maxX, maxY, 0), project(minX, maxY, 0)]
    .map(([px, py]) => `${px},${py + 3}`)
    .join(' ')
}

interface ExplodedFigureProps<Id extends string> {
  /** Site-wide figure number (see DESIGN.md, Figures). */
  number: number
  /** Assemblies from the top down. */
  assemblies: Assembly<Id>[]
  /** Accessible description of the drawing. */
  label: string
  /** The isolated assembly, when the parent controls it. */
  active?: Id | null
  onActiveChange?: (id: Id | null) => void
}

/**
 * An isometric object in stacked assemblies that comes apart once on load.
 * Callouts follow each assembly up, and hovering an assembly isolates it.
 * Pass `active` and `onActiveChange` to drive the isolation from outside.
 */
export default function ExplodedFigure<Id extends string>({
  number,
  assemblies,
  label,
  active: activeProp,
  onActiveChange,
}: ExplodedFigureProps<Id>) {
  const [apart, setApart] = useState(false)
  const [localActive, setLocalActive] = useState<Id | null>(null)
  const callouts = useMediaQuery('(min-width: 40rem)')

  const active = activeProp === undefined ? localActive : activeProp
  const setActive = onActiveChange ?? setLocalActive

  const drawing = useMemo(() => {
    // Paint from the bottom up, so each assembly covers the one below it.
    const painted = [...assemblies].reverse().map((assembly) => ({
      assembly,
      anchor: anchorOf(assembly),
      art: paintOrder(assembly.parts).map((part, index) => <Solid key={index} part={part} />),
    }))
    return {
      base: boundsOf(assemblies, 10),
      shadow: shadowOf(assemblies),
      painted,
      partCount: assemblies.reduce((total, assembly) => total + assembly.parts.length, 0),
    }
  }, [assemblies])

  const { base, shadow, painted, partCount } = drawing
  const view = { ...base, width: base.width + (callouts ? CALLOUT_ROOM : 0) }
  const labelX = base.x + base.width + 6

  // Runs after the first paint so the lift is a transition, not a jump.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setApart(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <figure className="flex h-full flex-col">
      <figcaption className="annot flex items-center justify-between gap-4">
        <span>
          <span className="text-ink">Fig. {number}</span> / {apart ? 'Exploded view' : 'Assembled'}
        </span>
        <span>{partCount} parts</span>
      </figcaption>

      <div className="relative my-auto py-6">
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          className="fig"
          role="img"
          aria-label={label}
          data-active={active ?? undefined}
          style={{ '--apart': apart ? 1 : 0 } as CSSProperties}
        >
          <polygon className="fig-shadow" points={shadow} />
          {painted.map(({ assembly, anchor, art }, order) => (
            <g
              key={assembly.id}
              className="fig-asm"
              data-on={active === assembly.id ? '' : undefined}
              style={{ '--layer': assembly.color, '--lift': assembly.lift, '--order': order } as CSSProperties}
              onPointerEnter={() => setActive(assembly.id)}
              onPointerLeave={() => setActive(null)}
            >
              {art}
              {callouts && (
                <g className="fig-leader" style={{ opacity: apart ? 1 : 0 }}>
                  <path
                    d={`M${anchor[0]} ${anchor[1]}l${LEADER_RISE} ${-LEADER_RISE}H${labelX}`}
                    className="fig-lit-line"
                    style={{ strokeWidth: 0.6 }}
                  />
                  <circle cx={anchor[0]} cy={anchor[1]} r="1.6" className="fig-lit" />
                </g>
              )}
            </g>
          ))}
        </svg>

        {callouts &&
          painted.map(({ assembly, anchor }, order) => {
            const y = anchor[1] - LEADER_RISE - (apart ? assembly.lift : 0)
            return (
              <p
                key={assembly.id}
                aria-hidden="true"
                className="fig-callout"
                style={
                  {
                    '--layer': assembly.color,
                    '--order': order,
                    left: `${((labelX - view.x) / view.width) * 100}%`,
                    top: `${((y - view.y) / view.height) * 100}%`,
                    opacity: apart ? (active && active !== assembly.id ? 0.4 : 1) : 0,
                  } as CSSProperties
                }
              >
                <b>{assembly.title}</b>
                <span>{assembly.parts.length} parts</span>
              </p>
            )
          })}
      </div>

      <div className="flex justify-end">
        <button type="button" className="fig-toggle" onClick={() => setApart((value) => !value)}>
          {apart ? 'Assemble' : 'Explode'}
        </button>
      </div>
    </figure>
  )
}
