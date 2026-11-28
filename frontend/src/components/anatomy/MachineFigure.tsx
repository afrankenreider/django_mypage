import { useEffect, useState, type CSSProperties } from 'react'
import { boundsOf, facesOf, paintOrder, project, type Part } from './iso'
import { machineLayers, machinePartCount, type Layer, type LayerId } from './machineModel'
import { useMediaQuery } from '../../hooks/useMediaQuery'

const base = boundsOf(machineLayers, 10)
/** Extra drawing width to the right of the machine for the callout labels. */
const CALLOUT_ROOM = 108
const LEADER_RISE = 12
/** Paint from the chassis up, so each assembly covers the one below it. */
const paintLayers = [...machineLayers].reverse()

const shadow = [project(-4, -4, 0), project(206, -4, 0), project(206, 146, 0), project(-4, 146, 0)]
  .map(([px, py]) => `${px},${py + 3}`)
  .join(' ')

function Solid({ part }: { part: Part }) {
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

/** Where each layer's leader starts: the right corner of its largest part. */
function anchorOf(layer: Layer): [number, number] {
  const largest = layer.parts.reduce((a, b) => (b.w * b.d > a.w * a.d ? b : a))
  return project(largest.x + largest.w, largest.y, largest.z + largest.h)
}

/** One assembly, painted once. Its parts never change, so neither does this. */
const assemblies = paintLayers.map((layer) => ({
  layer,
  anchor: anchorOf(layer),
  art: paintOrder(layer.parts).map((part, index) => <Solid key={index} part={part} />),
}))

/**
 * Fig. 1: an isometric machine in three assemblies. It is decoration: the
 * machine comes apart once on load, callouts follow each assembly up, and
 * hovering an assembly isolates it.
 */
export default function MachineFigure() {
  const [apart, setApart] = useState(false)
  const [active, setActive] = useState<LayerId | null>(null)
  const callouts = useMediaQuery('(min-width: 40rem)')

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
          <span className="text-ink">Fig. 1</span> / {apart ? 'Exploded view' : 'Assembled'}
        </span>
        <span>{machinePartCount} parts</span>
      </figcaption>

      <div className="relative my-auto py-6">
        <svg
          viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
          className="fig"
          role="img"
          aria-label="Isometric drawing of a machine in three assemblies: a display module, a logic board, and a chassis."
          data-active={active ?? undefined}
          style={{ '--apart': apart ? 1 : 0 } as CSSProperties}
        >
          <polygon className="fig-shadow" points={shadow} />
          {assemblies.map(({ layer, anchor, art }, order) => (
            <g
              key={layer.id}
              className="fig-asm"
              data-on={active === layer.id ? '' : undefined}
              style={{ '--layer': layer.color, '--lift': layer.lift, '--order': order } as CSSProperties}
              onPointerEnter={() => setActive(layer.id)}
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
          assemblies.map(({ layer, anchor }, order) => {
            const y = anchor[1] - LEADER_RISE - (apart ? layer.lift : 0)
            return (
              <p
                key={layer.id}
                aria-hidden="true"
                className="fig-callout"
                style={
                  {
                    '--layer': layer.color,
                    '--order': order,
                    left: `${((labelX - view.x) / view.width) * 100}%`,
                    top: `${((y - view.y) / view.height) * 100}%`,
                    opacity: apart ? (active && active !== layer.id ? 0.4 : 1) : 0,
                  } as CSSProperties
                }
              >
                <b>{layer.title}</b>
                <span>{layer.parts.length} parts</span>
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
